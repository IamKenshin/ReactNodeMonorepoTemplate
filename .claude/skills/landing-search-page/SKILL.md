---
name: landing-search-page
description: Build a clean, accessible landing page with a hero section and a search bar that shows the top result in a card, in a React + Vite + TypeScript frontend with plain CSS (e.g. projects from the React/Node monorepo template, which proxies /api to a NestJS backend). Use this skill whenever the user wants a landing page, home page, hero section, search bar, search box, "look up" page, or a first/simple frontend for searching any kind of data (foods, products, recipes, docs, records), even if they only describe it loosely ("a page where users type something and see the result", "make a simple frontend for this API"), give a sketch or a site to take inspiration from, or ask to restyle such a page (colors, gradient, brand color).
---

# Landing page with search

Builds a single page: a slim top bar, a hero with a headline, tagline and search form, and a
results area where the top match appears as a rounded card. Submitting (Enter or the button) runs
the search. There is no autocomplete unless the user asks for it.

The starting point is a working, verified page in one pass, not a sketch. The page is small, so
the quality comes from the details: real data, every state handled, readable contrast, and a
check in a real browser.

## 1. Gather what you need (from the repo first, then the user)

Read the backend before asking anything. Find:

- **The search endpoint**: path, query parameters, validation limits (min/max query length,
  page size) and response shape. The frontend's limits should mirror the backend's, so a query the
  backend would reject with 400 is never sent.
- **What the card shows**: usually a title, a subtitle, one big primary figure and two to four
  secondary figures. If the search result lacks fields the card needs, look for a detail endpoint.
  The pattern then is: search with `limit=1`, then fetch the detail of the top match. If no
  endpoint provides a needed field, add it to the backend (see `references/backend-search.md`)
  rather than computing it in the browser. Business rules such as "which value counts as
  calories" belong in one backend function that later features can reuse.
- **Brand**: the primary color, name, and any inspiration site or sketch. If nothing is given,
  pick a calm default and say so. Take layout and feel from an inspiration site, never its name,
  logo or copy.

Ask only about what the repo can't tell you. A user who gave a sketch wants that layout, so
follow it: positions such as "name top center, big number in the middle, small figures below"
are requirements.

## 2. Pick colors with contrast checked first

Paths to `scripts/`, `assets/` and `references/` are relative to this skill's directory.

Run the palette script on the primary color before writing CSS:

```bash
python3 scripts/palette.py "#20ad13"
```

It prints the contrast of white and dark text on the color, and darker shades that pass WCAG AA
(4.5:1) for white text. Vivid brand colors often fail with white text: `#20ad13` is only 2.98:1.
Use the color as is where it's decorative or carries dark text, and use the darker shade for
buttons with white text and for colored numbers on white. Put the numbers in comments next to
the CSS variables, so whoever restyles later knows the constraint.

## 3. Build from the assets

Copy and adapt these files into `frontend/src/` (and update `<title>` in `frontend/index.html`):

| Asset                   | Becomes             | What to adapt                                                                                 |
| ----------------------- | ------------------- | --------------------------------------------------------------------------------------------- |
| `assets/api.ts`         | `api.ts`            | Paths and types to match the real endpoints. Only type the fields the UI uses.                |
| `assets/ResultCard.tsx` | e.g. `FoodCard.tsx` | Fields, labels, units and number formats.                                                     |
| `assets/App.tsx`        | `App.tsx`           | Copy text, `MIN_QUERY_LENGTH`/`MAX_QUERY_LENGTH` to match the backend, and the result wiring. |
| `assets/App.css`        | `App.css`           | The variables at the top: colors, page background, radii.                                     |

Keep these behaviors, which the assets already implement. Each one fixes a real problem:

- **One state union** (`idle | loading | found | empty | error`). The UI can't show a stale card
  under a "Searching…" message or an error next to a result.
- **AbortController per search**: a slow older response can't overwrite a newer one, and an
  aborted request sets no state.
- **Missing data is not zero**: render "No … data" or "—" when the backend returns `null`. A big
  colored dash in the primary-figure slot reads like a glitch, so use a short muted phrase there.
- **Accessibility**: a `role="search"` form, a visually hidden label, `aria-live="polite"` on
  results, `role="alert"` on errors, and the focus ring on the whole search box
  (`:focus-within`), not a second outline inside it.
- **"Top match of N"** under the card when there are more matches, so users know more exist.
- **No placeholder logo.** Show the product name as text unless the user has a logo.

### Hero gradient

The default hero is a solid vertical gradient from a dark shade of the brand color, through the
AA-passing shade at 50%, into the page background at 100%. The hero then flows into the results
section with no edge. Keep white text in the top half, where the gradient is still dark. Avoid
a bright mid-stop behind the search box, which shows up as a stripe. Skip dot or noise overlays
unless asked. If the user wants a different gradient, re-check where the text sits on it
(step 4).

## 4. Verify in a real browser

Formatting tools can rewrite files between your edits, so re-read a file before editing it
again after running Prettier.

1. Run the repo's checks (lint, typecheck, format, build). Run backend tests too if you changed
   the backend.
2. Start the backend and Vite (`npm run dev`, or the backend's built `dist/main.js` plus
   `npm run dev -w frontend`). Wait for `http://localhost:5173/api/health` (or any API route) to
   answer.
3. Screenshot it with the bundled script. Pass the queries to try, ideally a typo, an item with
   missing data, and a query with no match:

   ```bash
   node scripts/screenshot.cjs --out /tmp/shots --query "greek yogrt" --query "salt" --empty-query "zzzzqq"
   ```

   It needs Playwright with Chromium. If `require('playwright')` fails, run it with
   `NODE_PATH` set to a `node_modules` that has Playwright. It drives desktop (1280×900) and mobile (390×844) at 2× scale, submits each query, waits for
   the card or the no-match message, and saves PNGs. It also prints any console errors and
   where the headline, tagline and search box sit in the hero, as % of its height. With the
   default gradient, text must end above about 50%.

4. Look at every screenshot yourself before showing the user. Check alignment, wrapping on
   mobile, missing-data rendering, the focus ring and gradient bands. A button can be caught
   mid-transition from its disabled color, so don't "fix" a shade from a single frame.
5. Send the user the desktop and mobile screenshots, then summarize what they show.

Report honestly: if the repo has no frontend test setup, say the page was verified in a
browser rather than by automated tests.

## 5. Typical follow-ups

- **"Change the colors to X"**: rerun `palette.py`, change only the CSS variables and the hero
  gradient, re-screenshot, and grep that no old color names remain.
- **"Make the hero gradient …"**: change the stops, then re-check the text position output from
  `screenshot.cjs` against where the gradient is dark.
- **"Show more results" or "add autocomplete"**: the state union and `api.ts` extend naturally.
  Debounce autocomplete requests (about 200 ms) and keep the AbortController.
