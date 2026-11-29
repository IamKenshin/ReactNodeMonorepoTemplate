# React + Node Monorepo Template

Starter template for full-stack TypeScript projects: a React SPA and a NestJS API in one npm-workspaces monorepo, backed by PostgreSQL.

| Package     | Stack                                                                       |
| ----------- | --------------------------------------------------------------------------- |
| `backend/`  | NestJS 12, TypeScript (strict), PostgreSQL + TypeORM, class-validator, Jest |
| `frontend/` | React 19, TypeScript, Vite                                                  |

Out of the box it ships one real endpoint (`GET /health`) plus the tooling around it: shared lint/format/TS config, unit and e2e tests, migrations, a Dockerized Postgres, and Claude Code review agents.

## Project scaffolding

```text
.
├── backend/                      NestJS API (CommonJS build)
│   ├── scripts/
│   │   └── jest.mjs              Jest launcher (runs under --experimental-vm-modules)
│   ├── src/
│   │   ├── config/
│   │   │   └── database.config.ts  buildDatabaseOptions(): the ONE place DB settings live
│   │   ├── health/               Example feature module
│   │   │   ├── health.controller.ts       GET /health (app + DB ping via Terminus)
│   │   │   ├── health.controller.spec.ts  Unit spec, next to its source
│   │   │   └── health.module.ts
│   │   ├── migrations/           TypeORM migrations (synchronize is always off)
│   │   ├── app.module.ts         Root module: ConfigModule + TypeORM + features
│   │   ├── data-source.ts        DataSource for the TypeORM CLI
│   │   └── main.ts               Bootstrap + global ValidationPipe
│   ├── test/
│   │   ├── health.e2e-spec.ts    HTTP e2e spec (supertest, no DB needed)
│   │   └── jest-e2e.json
│   ├── nest-cli.json
│   ├── package.json
│   ├── tsconfig.json             Extends ../tsconfig.base.json
│   └── tsconfig.build.json
├── frontend/                     React SPA (native ESM)
│   ├── src/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── vite-env.d.ts
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json             Project references ↓
│   ├── tsconfig.app.json         src/
│   ├── tsconfig.node.json        vite.config.ts
│   └── vite.config.ts            Dev server :5173, proxies /api/* → backend
├── .claude/                      Claude Code setup
│   ├── agents/
│   │   ├── reviewer.md           Read-only code reviewer
│   │   └── migration-guard.md    Read-only entity/migration checker
│   └── hooks/
│       └── readonly-bash.mjs     Allowlist hook that keeps the agents read-only
├── .env.example                  One shared .env for compose, backend and Vite
├── docker-compose.yml            Postgres 17
├── eslint.config.mjs             Single flat ESLint config for both packages
├── tsconfig.base.json            Shared strict TypeScript settings
├── .prettierrc.json / .editorconfig / .gitattributes   Formatting + LF line endings
├── .node-version / .npmrc        Node pin + engine-strict installs
├── CLAUDE.md                     Conventions and gotchas for Claude Code
└── package.json                  Workspaces + root scripts
```

### How the pieces connect

```mermaid
flowchart LR
    browser([Browser])

    subgraph frontend["frontend/ (Vite :5173)"]
        spa[React SPA]
        proxy["/api/* proxy<br/>(strips /api)"]
    end

    subgraph backend["backend/ (NestJS :3000)"]
        pipe[Global ValidationPipe]
        features["Feature modules<br/>(health, …)"]
        dbconf[buildDatabaseOptions]
    end

    cli[TypeORM CLI<br/>data-source.ts]
    pg[(Postgres 17<br/>docker-compose)]
    env[/.env at repo root/]

    browser --> spa
    spa -- "fetch /api/health" --> proxy
    proxy -- "GET /health" --> pipe --> features
    features --> dbconf --> pg
    cli -- migrations --> dbconf

    env -. POSTGRES_* .-> pg
    env -. "PORT, DB_*" .-> backend
    env -. DB_* .-> cli
    env -. VITE_* .-> frontend
```

### Shared tooling

```mermaid
flowchart TD
    base[tsconfig.base.json<br/>strict, noUncheckedIndexedAccess, …]
    base --> bts[backend/tsconfig.json<br/>nodenext · CommonJS · decorators]
    base --> fapp[frontend/tsconfig.app.json<br/>bundler · react-jsx]
    base --> fnode[frontend/tsconfig.node.json<br/>vite.config.ts]

    eslint[eslint.config.mjs<br/>type-aware typescript-eslint] --> b2[backend/** rules<br/>Node + Jest globals]
    eslint --> f2[frontend/** rules<br/>react-hooks, react-refresh]
    eslint --> prettier[eslint-config-prettier last<br/>Prettier owns formatting]
```

## Starting a new project from this template

1. Create the repo from this one, either with **Use this template** on GitHub or with `gh repo create <name> --template IamKenshin/ReactNodeMonorepoTemplate --clone`.
2. Rename the placeholders:
   - `name` in `package.json` (`react-node-monorepo-template`) and the `@app/*` scope in `backend/package.json`, `frontend/package.json`. Then run `npm install` to refresh `package-lock.json`.
   - `container_name` and DB defaults in `docker-compose.yml`, `.env.example` and `backend/src/config/database.config.ts` (`app` / `app_db`).
   - The page `<title>` in `frontend/index.html` and the heading in `frontend/src/App.tsx`.
   - The **Project** section of `CLAUDE.md`, and this README.
3. Update the copyright line in `LICENSE` if needed.
4. Add features as Nest modules under `backend/src/<feature>/`, following `health/`.

## Prerequisites

- Node.js ≥ 20.19 (developed on Node 26; pinned in `.node-version` for fnm/nvm) and npm ≥ 7
  - Check with `node --version` before running anything. An older Node fails with obscure errors such as
    `SyntaxError: Unexpected string`, and `.npmrc` makes `npm install` refuse to run on it.
- Docker (for the local Postgres container)

## Getting started

```sh
cp .env.example .env      # shared by docker-compose, the backend and Vite
npm install
npm run db:up             # start Postgres and wait until healthy
npm run dev               # backend on :3000, frontend on :5173
```

Check it's alive: `curl http://localhost:3000/health`. The frontend dev server also proxies `/api/*` to the backend, so `http://localhost:5173/api/health` works too.

## Scripts (run from the repo root)

| Script                                 | What it does                                       |
| -------------------------------------- | -------------------------------------------------- |
| `npm run dev`                          | Backend (watch mode) + frontend dev server         |
| `npm run dev:backend` / `dev:frontend` | Run one side only                                  |
| `npm run build`                        | Build both packages                                |
| `npm run typecheck`                    | `tsc --noEmit` in both packages                    |
| `npm run lint` / `lint:fix`            | ESLint (shared root config, type-aware)            |
| `npm run format` / `format:check`      | Prettier                                           |
| `npm test`                             | Backend unit tests (Jest)                          |
| `npm run test:e2e`                     | Backend e2e tests (Jest + supertest, no DB needed) |
| `npm run db:up` / `db:down`            | Start / stop the Postgres container                |

Database migrations (TypeORM CLI, `synchronize` is off):

```sh
npm run migration:generate -w backend -- src/migrations/<Name>
npm run migration:run -w backend
npm run migration:revert -w backend
```

## Notes

- NestJS 12 packages are ESM-only while the backend compiles to CommonJS, so Jest runs under
  `node --experimental-vm-modules` (see `backend/scripts/jest.mjs`), matching the official Nest 12 template.
- TypeScript is pinned to `~6.0`: typescript-eslint and ts-jest don't support TypeScript 7 yet.
- See `CLAUDE.md` for the full set of conventions (config loading, request pipeline, testing strategy).

## License

[MIT](LICENSE)
