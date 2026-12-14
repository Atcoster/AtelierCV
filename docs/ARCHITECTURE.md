# AtelierCV Architecture

AtelierCV is a single-repository full-stack TypeScript application powered by **Vite+ (`vite-plus`) + React 19 + React Router 8** on the client and **Hono on Node.js (`>=22.13.0`) + `node:sqlite`** on the server.

---

## 1. High-Level Layers

```mermaid
flowchart TD
    Client["Client SPA (src/main.tsx, src/router.tsx, src/pages/, src/components/)"]
    Context["Client Contexts (AuthProvider, I18nProvider, ToastProvider)"]
    Hono["Hono HTTP Server (src/server/app.ts, src/server/routes/mount-api.ts)"]
    Handlers["API Handlers (src/server/api/** — Zod validation + withAuth)"]
    Domain["Domain Engines (src/lib/ai/, src/lib/ats/, src/lib/export/, src/lib/parsers/, src/lib/templates/)"]
    Repos["SQLite Repositories (src/lib/db/repositories/* — user_id scoped)"]
    SQLite["SQLite WAL Database (src/lib/db/client.ts -> ./data/atelier-cv.db)"]

    Client --> Context
    Client -->|"fetch /api/*"| Hono
    Hono --> Handlers
    Handlers --> Domain
    Handlers --> Repos
    Domain --> Repos
    Repos --> SQLite
```

### Folder Responsibilities

| Path | Responsibility |
| :--- | :--- |
| `public/`, `index.html` | SPA HTML shell, PWA manifest (`manifest.webmanifest`) + shell-only service worker (`sw.js`), `/logo.webp`, PNG/ICO icons, and external anti-FOUC `/theme-init.js` (so production CSP avoids `'unsafe-inline'` scripts). |
| `desktop/` | Isolated Electron desktop shell (`main.mjs`, `preload.cjs`, `electron-builder.yml`) packaging AtelierCV for Windows, macOS, and Linux with OS user-data persistence (`ATELIER_DATA_DIR`, `ATELIER_CLIENT_DIST_DIR`) and built-in Chromium PDF printing. |
| `src/main.tsx`, `src/router.tsx` | SPA bootstrap, 32 offline `@fontsource` imports (`src/lib/fonts.ts`, `src/lib/fonts-loader.ts`, `src/lib/fonts-shell.ts`), lazy-loaded routes (public, studio, standalone print), and browser-only PWA registration. |
| `src/pages/` | Thin route entry components (`landing-page.tsx`, `auth-pages.tsx`, `studio-layout-page.tsx`, studio pages, `print-cv-page.tsx`, `print-cover-letter-page.tsx`, `print-template-preview-page.tsx`). |
| `src/components/ui/` | Shared accessible UI primitives (`Button`, `Card`, `Dialog`, `Input`, `Select`, `Tabs`, `Toast`, `Badge`, `Skeleton`, `EmptyState`, `ErrorBanner`, `focus-trap.ts`). |
| `src/components/<domain>/` | Feature-scoped components (`applications/`, `auth/`, `career-tools/`, `cover-letters/`, `cv-renderer/`, `dashboard/`, `editor/`, `landing/`, `layout/`, `onboarding/`, `profile/`, `templates/`). |
| `src/server/` | Hono server (`app.ts`, `index.ts`), AsyncLocalStorage request context (`request-context.ts`), auth/rate-limit/origin helpers (`route-helpers.ts`), route table (`routes/mount-api.ts`), and 81 REST endpoints (`api/**`, `routes/print-data.ts`, `routes/clone-preview-store.ts`). |
| `src/lib/db/` | `node:sqlite` singleton & `v1`–`v9` migrations (`connection.ts`, `migrations-v1-v4.ts`, `migrations.ts`, `schema-core.ts`, `schema-features.ts`) and `user_id`-scoped repositories (`repositories/`). |
| `src/lib/auth/` | Auth mode resolution & local workspace provisioning (`mode.ts`), `scrypt` password hashing (`password.ts`), DB-backed signed session cookies (`session.ts`), and scoped HMAC print tokens (`print-token.ts`). |
| `src/lib/security/` | AES-256-GCM encryption (`crypto.ts`), SSRF & Local LLM URL guards (`ssrf.ts`, `local-llm-url.ts`), upload magic-byte checks (`upload.ts`), rate limiter (`rate-limit.ts`), secret redacting logger (`logger.ts`), and startup secret checks (`startup-check.ts`). |
| `src/lib/visual-clone/` | Free local vector cloner (`photo-erase.ts`, `photo-detector.ts`, `primitive-fit.ts`, `bezier-fit.ts`, `contour-tracer.ts`), `.pdf` template rasterization (`pdf-template-rasterizer.ts`), Multi-Image Fusion (`multi-image-fusion.ts`), structural scorer (`structural-fidelity.ts`), and hermetic Deep Visual Polish (`visual-polish.ts`). |
| `src/lib/ai/` | Multi-provider LLM router (`provider.ts`), Local LLM connector (`local-llm.ts`, optional Ollama Fast Mode), fact-safety validator (`factual-guard.ts`), CV/Cover Letter/Template generators & Vision AI fusion director, Career Tools, and Profile Coach. |
| `src/lib/export/` | Playwright Chromium print-to-PDF (`pdf-playwright.ts`) + `pdf-lib` fallback (`pdf-exporter.ts`), 300 DPI exact visual & editable `DOCX` (`docx-exporter.ts`, `docx/exact-visual.ts`, `playwright-capture.ts`), `HTML` (`html-exporter.ts`), and `TXT` (`txt-exporter.ts`). |
| `src/lib/templates/` | 51 built-in CV templates (`catalog/`), 16 cover letter templates (`cover-letters/`), 30 color palettes (`palettes/`), variant presets (`variants/`), sandboxed HTML+CSS templates (`html-template/`), and localized sample profiles (`sample-profile/`). |
| `src/lib/i18n/` | 5 locales × 6 domain JSON files (`locales/{en,es,nl,de,fr}/*.json`, 21 namespaces, 3,110 aligned keys per locale), typed mergers (`messages/*.ts`), React `useI18n()` (`context.tsx`), server locale resolver (`server.ts`), and document formatters (`cv-labels.ts`). |
| `extensions/ateliercv-linkedin-clipper/` | Cross-browser MV3 **Deep Capture** extension (`Chrome`, `Edge`, `Brave`, `Arc`, `Firefox 121+`) that scrolls/expands LinkedIn profiles, reads Contact Info + `/details/*` sub-pages + photo, and delivers payloads to `src/components/profile/workspace/use-linkedin-clip-receiver.ts` and `src/lib/parsers/linkedin/clipper-metadata.ts`. |
| `src/types/` | Shared Zod schemas and TypeScript domain interfaces (`profile.ts`, `cv.ts`, `career.ts`, `analysis.ts`, `ai.ts`, `settings.ts`, `common.ts`, `universal-clone.ts`). |

---

## 2. Authentication & Print-Token Flow

1. **Authentication Modes (`src/lib/auth/mode.ts`):**
   - **`AUTH_MODE=local` (dev default; loopback-restricted in prod):** Single-user local-first mode that automatically resolves unauthenticated requests to a persistent local SQLite workspace user (`local@ateliercv.local` or existing non-demo local user), taking `/` straight to `/dashboard` (with `/welcome` kept for the landing showcase). In `NODE_ENV=production`, `src/server/index.ts` fails closed if `AUTH_MODE=local` is bound to a non-loopback host (`0.0.0.0`) unless `ALLOW_UNAUTHENTICATED_LAN_LOCAL=true` is explicitly set.
   - **`AUTH_MODE=accounts` (production / Docker default):** Multi-user email/password authentication enforcing strict `401` checks on protected `/api/*` routes and full tenant isolation via HTTP-only signed sessions.

2. **Session Authentication (`src/lib/auth/session.ts`):**
   - Passwords are hashed with Node `crypto.scrypt` and compared with `crypto.timingSafeEqual`.
   - Login/registration/demo creation inserts a session record (`sessions` table storing SHA-256 `token_hash`) and sets an HTTP-only, `SameSite=Lax` signed `atelier_session` cookie (with `Secure` when served over HTTPS).
   - Every protected `/api/*` handler wraps execution in `withAuth()` and scopes all repository operations by `user.id`.
   - Ephemeral demo accounts (`users.is_ephemeral = 1`) are seeded locally on demand (can be disabled via `ENABLE_DEMO_MODE=false`) and pruned periodically.

3. **Signed Print-Route Flow (`src/lib/auth/print-token.ts`, `src/lib/export/pdf-playwright.ts`):**
   - When a user exports a CV or Cover Letter to PDF, the server mints a short-lived HMAC-signed print token scoped strictly to `{ resourceType, resourceId, userId }` (plus a matching avatar token when the CV displays a local portrait).
   - Headless Chromium opens `/print/cv/:id?token=...` or `/print/cover-letter/:id?token=...` against a validated loopback origin (`INTERNAL_APP_URL` / `http://127.0.0.1:<port>`).
   - The standalone print page fetches `/api/print/cv/:id` or `/api/print/cover-letter/:id` with that token, renders the exact same React sheet component (`src/components/cv-renderer/`) with offline `@fontsource` fonts, waits for `document.fonts.ready`, and prints to PDF.
   - If Chromium is unavailable on the host, AtelierCV falls back seamlessly to structured `pdf-lib` generation (`X-Export-Engine: pdf-lib-fallback`).
   - **Hermetic Template Polish Calibration (`POST /api/templates/custom/polish`, `/print/template-preview/:token`):** Uses an in-memory ephemeral token (`clone-preview-store.ts`), a 1-slot Chromium semaphore, and strict loopback-only request routing (`visual-polish-browser.ts`) guarded by a monotonic ratchet (`visual-polish.ts`) so Deep Visual Polish never degrades structural fidelity.

---

## 3. AI BYOK, PII Redaction & Local LLM Pipeline

- **BYOK Encryption:** Cloud API keys (`OpenAI`, `Anthropic`, `Gemini`) and optional Local LLM bearer tokens are encrypted at rest in `user_settings` using **AES-256-GCM** (`src/lib/security/crypto.ts`) derived from `APP_ENCRYPTION_KEY`. Keys are never returned to the browser after saving (only boolean `has*Key` flags).
- **PII Redaction (`src/lib/ai/provider.ts`):** When `privacyRedactPii` is enabled (on by default), outbound prompts to cloud providers replace candidate name, email, phone, and street addresses with tokens (`[CANDIDATE_NAME]`, `[EMAIL_REDACTED]`, `[PHONE_REDACTED]`, `[ADDRESS_REDACTED]`) and restore `[CANDIDATE_NAME]` locally in structured output. Local LLM requests stay on your machine/LAN and skip cloud fallback.
- **Local LLM Safety (`src/lib/security/local-llm-url.ts`, `src/lib/ai/local-llm.ts`):**
  - Validates base URLs (`http`/`https`, loopback/LAN/mDNS hosts, optional `ALLOW_LOCAL_LLM=false` kill switch and `LOCAL_LLM_ALLOWED_HOSTS` allowlist).
  - Uses `redirect: 'manual'` (rejecting `3xx` redirects to prevent SSRF bypasses) and enforces bounded response-size caps.
  - Supports `Ollama` (`/api/tags`, `/api/show`, `/v1/chat/completions`), `LM Studio`, `llama.cpp`, and custom OpenAI-compatible servers.
- **Fact-Safety & Zero-Key Mode:** Every AI workflow validates JSON output against strict Zod schemas, passes through `factual-guard.ts` to flag invented employers/metrics, and falls back to deterministic local builders when no AI provider is connected.

---

## 4. Extending AtelierCV

### Adding a New Built-In CV Template
1. Add a `TemplateSpec` entry to the appropriate module under `src/lib/templates/catalog/` with a unique `id`, `category`, `tier` (`classic` or `premium` — displayed as **Signature** in the open-source UI; all 51 templates are free), `blueprint`, `typography`, `colors`, and `layout`.
2. If the template uses a custom visual architecture, add its style entry under `src/lib/templates/variants/` and corresponding renderer branch in `src/components/cv-renderer/`.
3. Keep every non-test `src/**/*.ts(x)` file strictly at or below `200` physical lines (`pnpm run check:lines`).
4. Run `pnpm typecheck` and `pnpm test` (`tests/templates-customization.test.ts` automatically validates unique IDs, hex colors, and margins across the catalog).

### Adding a 6th UI & Document Locale
1. Add the new locale code to `SUPPORTED_LOCALES`, `AppLocaleSchema`, and `LOCALE_META` in `src/lib/i18n/locales.ts`.
2. Copy `src/lib/i18n/locales/en/*.json` (all 6 namespaces: `common.json`, `coverLetters.json`, `documents.json`, `editor.json`, `onboardingProfile.json`, `studioTemplates.json`) into `src/lib/i18n/locales/<locale>/` and translate every string while preserving `{placeholder}` tokens.
3. Add `src/lib/i18n/messages/<locale>.ts` exporting the merged `Messages` object and register it in `src/lib/i18n/messages/index.ts`.
4. Add locale copy in `src/lib/ai/profile-coach.ts` and localized export metadata if needed (`src/lib/export/localization.ts`).
5. Run `pnpm test` (`tests/i18n-completeness.test.ts` verifies 100% key and `{placeholder}` parity across all locales).
