#!/usr/bin/env node
// Screenshot a landing + search page at desktop and mobile sizes, run searches, and report
// console errors and where the hero text sits on the hero (for gradient checks).
//
// Usage:
//   node screenshot.cjs [--url http://localhost:5173] [--out ./shots]
//                       [--query "greek yogrt"]... [--empty-query "zzzzqq"]
//                       [--card article] [--status .status]
//
// Needs Playwright (require('playwright')) with a Chromium build. Exits 1 on console errors
// or when a search shows neither a card nor a status message.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

function parseArgs(argv) {
  const args = {
    url: 'http://localhost:5173',
    out: './shots',
    queries: [],
    empty: [],
    card: 'article',
    status: '.status',
  };
  for (let i = 0; i < argv.length; i++) {
    const [flag, value] = [argv[i], argv[i + 1]];
    if (flag === '--url') args.url = value;
    else if (flag === '--out') args.out = value;
    else if (flag === '--query') args.queries.push(value);
    else if (flag === '--empty-query') args.empty.push(value);
    else if (flag === '--card') args.card = value;
    else if (flag === '--status') args.status = value;
    else {
      console.error(`unknown argument: ${flag}`);
      process.exit(2);
    }
    i++;
  }
  return args;
}

const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'q';

async function heroLayout(page) {
  return page.evaluate(() => {
    const hero = document.querySelector('.hero') ?? document.querySelector('main section');
    if (!hero) return null;
    const h = hero.getBoundingClientRect();
    const pct = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return `${Math.round(((r.top - h.top) / h.height) * 100)}–${Math.round(((r.bottom - h.top) / h.height) * 100)}%`;
    };
    return {
      heroHeight: Math.round(h.height),
      heading: pct(hero.querySelector('h1')),
      tagline: pct(hero.querySelector('p')),
      search: pct(hero.querySelector('form')),
      background: getComputedStyle(hero).backgroundImage.slice(0, 160),
    };
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  fs.mkdirSync(args.out, { recursive: true });
  const browser = await chromium.launch();
  const viewports = [
    { name: 'desktop', width: 1280, height: 900 },
    { name: 'mobile', width: 390, height: 844 },
  ];
  let failed = false;

  for (const vp of viewports) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.goto(args.url, { waitUntil: 'networkidle' });
    const idle = path.join(args.out, `${vp.name}-idle.png`);
    await page.screenshot({ path: idle, fullPage: true });
    console.log(`[${vp.name}] hero layout`, JSON.stringify(await heroLayout(page)));
    console.log(`[${vp.name}] ${idle}`);

    const input = page.locator('form[role="search"] input, input[type="search"]').first();
    const runs = [...args.queries.map((q) => [q, false]), ...args.empty.map((q) => [q, true])];
    for (const [q, expectEmpty] of runs) {
      await input.fill(q);
      await input.press('Enter');
      // Wait for the requests to finish, so the previous query's card can't count as a result.
      await page.waitForTimeout(100);
      await page.waitForLoadState('networkidle');
      const card = page.locator(args.card).first();
      const status = page
        .locator(args.status)
        .filter({ hasNotText: /Searching/ })
        .first();
      try {
        // .first(): the card and a "Top match of N" status can both be showing.
        await (expectEmpty ? status : card.or(status).first()).waitFor({ timeout: 10000 });
      } catch {
        console.log(`[${vp.name}] FAIL "${q}": neither card nor status appeared`);
        failed = true;
      }
      if (expectEmpty && (await card.count())) {
        console.log(`[${vp.name}] FAIL "${q}": expected no match but a card is showing`);
        failed = true;
      }
      await page.waitForTimeout(250); // let transitions settle before the shot
      const file = path.join(args.out, `${vp.name}-${slug(q)}.png`);
      await page.screenshot({ path: file, fullPage: true });
      const shown = (await card.count())
        ? (await card.innerText()).replace(/\s+/g, ' ').slice(0, 120)
        : await status.innerText().catch(() => '(nothing)');
      console.log(`[${vp.name}] "${q}" -> ${shown}\n           ${file}`);
    }

    if (errors.length) {
      failed = true;
      console.log(`[${vp.name}] console errors:\n  ${errors.join('\n  ')}`);
    } else {
      console.log(`[${vp.name}] no console errors`);
    }
    await context.close();
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
