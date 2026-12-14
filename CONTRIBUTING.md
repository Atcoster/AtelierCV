# Contributing to AtelierCV

Thank you for your interest in contributing to **AtelierCV**! Whether you are fixing a bug, adding a CV template, improving translations, or strengthening self-hosting security, we appreciate your help.

## Prerequisites

- **Node.js `>= 22.13.0`** (required for built-in `node:sqlite` and `process.loadEnvFile`)
- **pnpm `11.x`** (`corepack enable` will automatically select the pinned `packageManager` version)
- Optional: local **Chromium / Chrome / Edge / Brave / Arc** for exact-layout Playwright PDF exports (built-in `pdf-lib` fallback works automatically without a browser)

## Local Development Setup

1. Fork and clone the repository:
   ```bash
   git clone https://github.com/Atcoster/AtelierCV.git
   cd AtelierCV
   ```
2. Install dependencies and enable the local Git privacy hooks:
   ```bash
   pnpm install
   pnpm run setup:hooks
   ```
   The `.githooks/pre-commit` and `.githooks/pre-push` hooks block personal emails, LinkedIn profile URLs, API secrets, local OS home paths, `.env`/SQLite files, and PNG metadata chunks before anything can leave your machine. By default, local hooks also require a `*@users.noreply.github.com` Git commit email to protect your personal email (override locally if needed with `ATELIER_ALLOW_REAL_GIT_EMAIL=1`).
3. Configure local environment variables:
   ```bash
   cp .env.example .env.local
   ```
   For development (`pnpm dev`), default fallback secrets are allowed automatically. For production smoke testing (`pnpm build && pnpm start`), generate three 32+ character secrets with `openssl rand -hex 32`.
4. Start the development servers (Vite+ SPA on `http://localhost:3000` with `/api` proxied to Hono on `3001`):
   ```bash
   pnpm dev
   ```

## Useful Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Run Vite+ client dev server (`:3000`) and Hono API server (`:3001`) |
| `pnpm typecheck` | Run TypeScript strict check (`tsc --noEmit`) |
| `pnpm lint` | Run Oxlint + `<= 200`-line source file check + repository hygiene check |
| `pnpm run check:lines` | Check that all non-test `src/**/*.ts(x)` files are `<= 200` physical lines |
| `pnpm run check:hygiene` | Block real emails, LinkedIn URLs, secrets, local paths, `.env`/DB files, and PNG metadata |
| `pnpm run setup:hooks` | Enable `.githooks/` pre-commit & pre-push privacy guards |
| `pnpm test` | Run Vitest unit & integration test suites (`vp test run`) |
| `pnpm run test:coverage` | Run tests with V8 coverage report |
| `pnpm build` | Build client bundle (`dist/client`) and Hono server (`dist/server/index.mjs`) |
| `pnpm start` | Run the compiled production server |
| `pnpm run audit` | Run high-severity dependency vulnerability audit |

## Engineering Guidelines

- **TypeScript Strictness:** Avoid `any`, `@ts-ignore`, and unsafe casts. Centralize domain types in `src/types/`.
- **Modular Source Files:** Keep every non-test `.ts` and `.tsx` file under `src/` strictly at or below **200 physical lines** (`pnpm run check:lines`, enforced inside `pnpm lint`).
- **Database Access & Migrations:** Keep all SQLite queries inside `src/lib/db/repositories/` using parameterized `?` bindings and explicit `user_id` tenant scoping. Any schema change must include an idempotent migration in `src/lib/db/migrations.ts` and an update to `docs/DATABASE.md`.
- **Input Validation:** Validate untrusted HTTP inputs with `zod` in `src/server/api/**` before passing data to repositories or external services.
- **5-Locale i18n Parity:** Never hardcode user-facing UI strings. Update all five locales (`en`, `es`, `nl`, `de`, `fr`) under `src/lib/i18n/locales/` with matching keys and `{placeholder}` tokens (verified by `tests/i18n-completeness.test.ts`).
- **Editorial Design System & Accessibility:** Reuse shared UI primitives from `src/components/ui/`, preserve Archival Light & Slate Studio Dark WCAG AA contrast (`--accent-fg` for foreground text/icons), and verify keyboard navigation.

## Pull Request Process

1. Open an issue first for major features or architectural changes so we can align on the design.
2. Create a descriptive branch from `dev` (e.g., `fix/pdf-margin-rounding` or `feat/dutch-template-labels`) and open your PR targeting `dev`. Direct pushes to `main` are blocked; releases are promoted via PR from `dev` into `main` once all CI checks pass.
3. Keep commits clean and focused, and never commit `.env*` files, API keys, or local `data/*.db` files.
4. Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build` before opening your PR.
5. Fill out `.github/PULL_REQUEST_TEMPLATE.md` completely, including light/dark screenshots for UI changes.

## Code of Conduct

All contributors and maintainers are expected to follow our [Code of Conduct](CODE_OF_CONDUCT.md).
