<div align="center">

<img src="public/logo.webp" alt="AtelierCV Logo" width="88" height="88" />

# AtelierCV

**Local-first editorial CV builder, Cover Letter studio, Template Gallery, and Connected Kanban Application Tracker.**

[![CI](https://github.com/Atcoster/AtelierCV/actions/workflows/ci.yml/badge.svg)](https://github.com/Atcoster/AtelierCV/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-1B4332.svg)](LICENSE)
[![Node.js >= 22.13](https://img.shields.io/badge/Node.js-%3E%3D22.13-339933.svg?logo=node.js&logoColor=white)](package.json)
[![React 19](https://img.shields.io/badge/React-19-181613.svg?logo=react&logoColor=61DAFB)](package.json)
[![Hono](https://img.shields.io/badge/Hono-4.13-E36002.svg?logo=hono&logoColor=white)](package.json)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-5.8_Strict-3178C6.svg?logo=typescript&logoColor=white)](tsconfig.json)
[![Zod v4](https://img.shields.io/badge/Zod-4.6_%7C_0_Audit_Issues-1B4332.svg)](package.json)

[![51 Templates](https://img.shields.io/badge/CV_Templates-51_Built--in-1B4332.svg)](#features)
[![5 Languages](https://img.shields.io/badge/Locales-EN_%7C_ES_%7C_NL_%7C_DE_%7C_FR-3F4E47.svg)](#features)
[![Tests 320 Passing](https://img.shields.io/badge/Tests-52_Suites_%7C_320_Passing-15803D.svg)](#development-scripts)
[![Download Desktop App](https://img.shields.io/badge/Desktop-Win_%7C_Mac_%7C_Linux-1B4332.svg)](docs/DESKTOP_AND_PWA.md)
[![Live Showcase](https://img.shields.io/badge/Website-Live_Showcase-1B4332.svg)](https://atcoster.github.io/AtelierCV/)
[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/Atcoster/AtelierCV?quickstart=1)

[Live Page](https://atcoster.github.io/AtelierCV/) · [Run in Codespaces](https://codespaces.new/Atcoster/AtelierCV?quickstart=1) · [Overview](#overview) · [Download Desktop](docs/DESKTOP_AND_PWA.md) · [Screenshots](#screenshots) · [Features](#features) · [Quickstart](#quickstart) · [Tech Stack](#technology-stack) · [Architecture](#architecture-overview) · [Environment](#environment-variables) · [Contributing](CONTRIBUTING.md)

</div>

---

## Overview

**AtelierCV** is an open-source, self-hostable career studio designed like a precision print atelier. Store your entire career history once in a local SQLite database (`node:sqlite`), tailor print-grade **A4** and **US Letter** documents across **51 built-in CV templates** and **16 cover letter templates**, connect your own cloud AI keys or a local LLM (**Ollama**, **LM Studio**, **llama.cpp**), or run **100% offline** with zero API keys required.

---

## Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <strong>Studio Dashboard — Recharts 3 Analytics (Archival Light)</strong><br /><br />
      <img src="docs/screenshots/dashboard-light.png" alt="AtelierCV Studio Dashboard in Archival Light mode showing Recharts 3 analytics" width="100%" />
    </td>
    <td width="50%" align="center">
      <strong>Studio Dashboard — Botanical Slate Dark</strong><br /><br />
      <img src="docs/screenshots/dashboard-dark.png" alt="AtelierCV Studio Dashboard in Botanical Slate Dark mode showing Recharts 3 analytics" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>Live Split-Screen Editor (Botanical Slate Dark)</strong><br /><br />
      <img src="docs/screenshots/editor-dark.png" alt="AtelierCV live split-screen CV editor in Slate Dark mode" width="100%" />
    </td>
    <td width="50%" align="center">
      <strong>51-Template Gallery &amp; Visual Cloner</strong><br /><br />
      <img src="docs/screenshots/templates-light.png" alt="AtelierCV 51-template gallery with real scaled CV previews" width="100%" />
    </td>
  </tr>
</table>

<p align="center">
  <strong>Mobile-First Responsive Studio &amp; Touch Ergonomics (390&times;844)</strong><br /><br />
  <img src="docs/screenshots/editor-mobile.png" alt="AtelierCV mobile-first editor preview at 390px viewport" width="280" />
</p>

---

## Features

- **51 Built-In CV Templates + AI Custom Template Studio, Sandboxed HTML+CSS & Local Visual Cloner**
  - 10 classic ATS-first templates + 41 signature editorial architectures across 9 categories, 8 layout blueprints, and 30 curated WCAG-checked color palettes.
  - Real scaled A4/Letter sheet previews (never wireframes), side-by-side comparison, favorites, **sandboxed AST-verified Custom HTML+CSS editable templates**, and an **AI Template Studio** with 32 bundled fonts and multilingual style prompt directives.
  - **Free Local Visual Cloner (`src/lib/visual-clone/`):** Traces any uploaded CV screenshot or **`.pdf` template** (pure-JS `pdfjs-dist` rasterization) into crisp geometric vector shapes via circular portrait ring erasure, 3×3 mask denoising, total-least-squares straight lines, Kasa circular arcs, and Schneider cubic Béziers.
  - **Multi-Image Fusion (2–4 Images):** Upload 2–4 reference CV images to synthesize one unified template combining the strongest structural geometry, harmonious palette, and micro-widgets (supported in both offline deterministic mode and Active Vision AI).
  - **Hybrid Active-AI-First + Deep Visual Polish (AI):** Uses your active local LLM (e.g., Ollama multimodal) or cloud Vision AI when configured—falling back seamlessly to the local engine—and refines layout/palette via hermetic Playwright calibration (`/print/template-preview/:token`) guarded by a monotonic ratchet.
- **Data-Driven Studio Dashboard & Mobile-First Responsive Editor**
  - Clean 6-section studio navigation (`Dashboard`, `My CVs`, `Templates`, `Career Profile`, `Cover Letters`, `Applications`) with real **Recharts 3** analytics (Profile Readiness radial gauge, Studio Activity stacked `ComposedChart`, ATS Health gauge & CV comparison, Application Pipeline, and 5-pillar Profile Strength Radar), scaled A4 thumbnails, and 1-click PDF export.
  - Live split-screen CV editor with real-time pagination, drag/reorder sections, typography/margins/colors/photo framing controls, per-document language toggle & AI translation, a 27-point ATS & quality check, immutable CV version snapshots with one-click restore, and `@container`-responsive mobile-first + `44×44px` coarse-pointer touch ergonomics.
- **Multi-Person Career Profiles (15 Sections) & Cross-Browser LinkedIn Clipper (Deep Capture)**
  - Manage multiple distinct person Career Profiles per account from the bottom-left sidebar switcher (switch, create, or delete profiles cleanly, with `cv_documents.profile_id` linking).
  - Structured master profile (personal details + cropped avatar, headline, summary, work experience, education, skills, certifications, languages, projects, volunteer, recommendations, additional sections, plus key achievements, strengths, my time, life philosophy, and interests).
  - Unified import for existing CVs (`.pdf`, `.docx`, `.odt`, `.txt`), LinkedIn exports (`.pdf`, `.zip`), or the bundled **LinkedIn Clipper extension** ([`extensions/ateliercv-linkedin-clipper/`](extensions/ateliercv-linkedin-clipper/README.md)) for **Chrome, Edge, Brave, Arc, and Firefox** across **Windows, macOS, and Linux** — featuring **Deep Capture (100% profile data)** (auto-scroll, `...see more` expansion, background Contact Info + `/details/*` sweep, and avatar capture), a prominent import progress modal with Cancel, direct auto-apply + auto-naming into empty profiles, wrong-person mismatch guard, lossless merge reconciliation, and fact-safety coaching in 5 languages.
- **Cover Letter Studio (16 Built-In Templates + Custom AI Templates)**
  - 8 distinct print layout styles (`editorial`, `executive`, `modern-split`, `minimal`, `bold-header`, `left-sidebar`, `monogram-frame`, `ribbon-accent`), 5 tones, 12 accent swatches, and direct linking to CVs and saved job analyses.
- **Connected Kanban Application Tracker**
  - Customizable pipeline columns, rich application dossiers linking your CV, cover letter, job analysis, recruiter details, salary range, priority, follow-up reminders, and SSRF-protected vacancy URL extraction.
- **6 Grounded Career Tools**
  - LinkedIn Optimizer, Professional Bio Generator (short / medium / speaker), Skills Gap Analyzer, CV Quality & Grammar Checker (with 1-click Auto-Fix), Interview Prep with STAR outlines, and Recruiter Outreach Generator.
- **Flexible AI Engine: Cloud BYOK, Local LLM, or Zero-Key Offline Mode**
  - **Cloud BYOK:** OpenAI, Anthropic, and Google Gemini with AES-256-GCM encrypted key storage, per-provider model selection, optional PII redaction before outbound prompts, and review/autopilot apply modes.
  - **Local LLM Studio:** Built-in presets for **Ollama** (including an optional low-latency **Ollama Fast Mode**), **LM Studio**, **llama.cpp**, and custom OpenAI-compatible local/LAN servers with automatic model discovery and zero-VRAM connection tests.
  - **Zero-Key Offline Mode:** Deterministic tailoring, visual cloning, multi-image fusion, ATS analysis, cover letter generation, and profile coaching work locally with no external API key.
- **Print-Grade Export Engine (Exact View Parity)**
  - Exact-layout PDFs (`Playwright Chromium` with `pdf-lib` fallback), **Exact Visual `DOCX`** (`exact` default) + **Editable Word `DOCX`** (`visual`) + **1-column ATS `DOCX`** (`ats`), `TXT`, and `JSON` in `A4` or `US Letter`.
  - **Cover Letters:** `PDF`, `DOCX`, and `TXT`.
  - Full workspace JSON export (`GET /api/settings/export-all`) and account deletion (`DELETE /api/account`).
- **Desktop Installers (`Win / Mac / Linux`) & Installable PWA**
  - **Installable PWA:** Install directly from Chrome, Edge, Brave, Arc, or macOS Safari (*Add to Dock*) via `manifest.webmanifest` and a privacy-safe shell Service Worker (`public/sw.js`) that never caches `/api/*` or `/print/*`.
  - **Desktop App (`desktop/`):** Packaged Electron desktop studio for **Windows (`.exe` + portable)**, **macOS (`arm64` + `x64` `.dmg`)**, and **Linux (`.AppImage` + `.deb`)** with built-in Chromium PDF printing, OS user-data SQLite storage, auto-generated local secrets, and automated builds via [`.github/workflows/release-desktop.yml`](.github/workflows/release-desktop.yml). See [docs/DESKTOP_AND_PWA.md](docs/DESKTOP_AND_PWA.md).
- **5-Language Internationalization (`en`, `es`, `nl`, `de`, `fr`)**
  - Full UI, document headings, localized dates/proficiencies, sample profiles, and exports across English, Spanish, Dutch, German, and French (across 6 domain JSON files / 22 namespaces).
- **Local-First & Privacy-Preserving**
  - Opens straight into your local Studio Dashboard with zero login required by default (`AUTH_MODE=local`), or switches to full multi-user email/password accounts with one environment variable (`AUTH_MODE=accounts`).
  - Built on Node's native `node:sqlite` (`WAL` mode, 13 tables, 9 versioned migrations), 32 offline bundled `@fontsource` font packages (zero external font CDN requests), scrypt password hashing, and HTTP-only signed session cookies.

---

## Technology Stack

| Layer | Technology | Version (`package.json`) |
| :--- | :--- | :--- |
| **Build & Toolchain** | Vite+ (`vite-plus` — Rolldown, Oxlint, Vitest) | `^1.9.0` |
| **Frontend** | React + React Router + Recharts | `^19.1.0` / `^8.5.3` / `^3.11.3` |
| **Styling & Icons** | Tailwind CSS v4 (`@tailwindcss/vite` `^4.3.5`) + `lucide-react` | `^4.0.0` / `^0.475.0` |
| **Typography** | 32 offline `@fontsource` / `@fontsource-variable` packages | `^5.3.1`–`^5.3.2` |
| **Backend Server** | Hono + `@hono/node-server` | `^4.13.23` / `^2.1.11` |
| **Language & Validation** | TypeScript (strict) + Zod | `^5.8.2` / `^4.6.7` |
| **Database** | Node.js built-in `node:sqlite` (`DatabaseSync`, WAL) | Node `>=22.13.0` |
| **Export & Parsing** | `playwright-core`, `pdf-lib`, `docx`, `pdfjs-dist`, `pdf-parse`, `mammoth`, `jszip` | `^1.50.0` / `^1.17.1` / `^9.1.0` |

---

## Architecture Overview

```mermaid
flowchart TD
    Browser["Browser SPA (React 19 + React Router + Tailwind v4)"]
    Vite["Vite+ Dev Server (:3000) / Static Dist in Prod"]
    Hono["Hono Node 22 Server (:3001 dev / :3000 prod)"]
    Auth["Session Auth & Print Tokens (scrypt + HMAC)"]
    API["81 Zod-Validated REST Endpoints (/api/*)"]
    DB["Local SQLite (node:sqlite WAL, 13 tables, 9 migrations)"]
    Clone["Free Local Visual Cloner & Multi-Image Fusion"]
    AI["AI Engine (BYOK Cloud / Local LLM / Deterministic)"]
    Export["Export Engine (Playwright Chromium PDF / Exact Visual DOCX / pdf-lib / TXT)"]

    Browser --> Vite
    Vite -->|"/api/* proxy (dev) or direct (prod)"| Hono
    Hono --> Auth
    Hono --> API
    API --> DB
    API --> Clone
    API --> AI
    API --> Export
    Clone -->|"/print/template-preview/:token (calibration)"| Hono
    Export -->|"/print/cv/:id & /print/cover-letter/:id (signed token)"| Hono
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for module boundaries, security pipelines, and extension guides (adding templates or new locales).

---

## Quickstart

### Option 1: Local Development (Node.js + pnpm)

**Prerequisites (Windows, macOS & Linux):** Node.js `>= 22.13.0` and `pnpm` (`corepack enable` activates `pnpm@11.24.0`). Exact-layout Playwright PDF exports automatically detect Chrome, Edge, Brave, Arc, or Chromium on macOS/Windows/Linux (with automatic `pdf-lib` fallback when no browser is installed).

1. **Clone and install dependencies:**
   ```bash
   git clone https://github.com/Atcoster/AtelierCV.git
   cd AtelierCV
   pnpm install
   ```

2. **Create `.env.local` from `.env.example` and generate three 32-byte secrets:**
   ```bash
   cp .env.example .env.local
   # Generate random secrets (run three times for SESSION_SECRET, APP_ENCRYPTION_KEY, PRINT_TOKEN_SECRET)
   openssl rand -hex 32
   ```
   *(In local development, `pnpm dev` can also run with dev fallback secrets, while production fails closed until all three secrets are set.)*

3. **Start the studio:**
   ```bash
   pnpm dev
   ```
   Open **http://localhost:3000** (Vite+ serves the SPA on `:3000` and proxies `/api/*` to the Hono server on `:3001`). By default (`AUTH_MODE=local`), AtelierCV opens directly into your personal Studio Dashboard with no sign-up or login required (the landing showcase remains available at `/welcome`). For shared or public self-hosted deployments, set `AUTH_MODE=accounts` in `.env` / `.env.local` to require multi-user registration and sign-in.

### Option 2: Docker Compose (Self-Hosted with Chromium PDF & Exact Visual DOCX Export)

1. Copy `.env.example` to `.env` and fill in `SESSION_SECRET`, `APP_ENCRYPTION_KEY`, and `PRINT_TOKEN_SECRET` (`openssl rand -hex 32` each).
2. Build and start:
   ```bash
   docker compose up -d --build
   ```
3. Open **http://localhost:3000**. Your SQLite database and uploaded assets persist in `./data` mounted to `/app/data`.

See [docs/SELF_HOSTING.md](docs/SELF_HOSTING.md) for pre-built GHCR images, reverse-proxy setup, multi-user hardening flags, Playwright Chromium notes, and connecting Docker containers to Ollama on your host machine.

### Option 3: Desktop App (`.exe`, `.dmg`, `.AppImage`) or Browser PWA
- **PWA:** Open AtelierCV in Chrome, Edge, Brave, Arc, or macOS Safari (*File → Add to Dock*) and click **Install AtelierCV**.
- **Desktop Installers (No Node.js/Docker required):** Download or build native **Windows (`.exe`)**, **macOS (`.dmg`)**, and **Linux (`.AppImage` / `.deb`)** builds via `desktop/` and GitHub Actions. See [docs/DESKTOP_AND_PWA.md](docs/DESKTOP_AND_PWA.md).

---

## Environment Variables

Copy [`.env.example`](.env.example) to `.env.local` (development) or `.env` (Docker/production):

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `AUTH_MODE` | `local` (dev) / `accounts` (prod) | Access mode: `local` (zero-login single-user workspace; requires loopback `HOST=127.0.0.1` or `ALLOW_UNAUTHENTICATED_LAN_LOCAL=true` in production) or `accounts` (multi-user email/password auth & session isolation) |
| `ALLOW_UNAUTHENTICATED_LAN_LOCAL` | `false` | Set `true` **only** if intentionally running `AUTH_MODE=local` in production on `HOST=0.0.0.0` inside a private LAN |
| `SESSION_SECRET` | *(required in prod)* | 32+ char secret signing HTTP-only `atelier_session` cookies |
| `APP_ENCRYPTION_KEY` | *(required in prod)* | 32+ char key encrypting stored BYOK / local LLM API keys (AES-256-GCM) |
| `PRINT_TOKEN_SECRET` | *(required in prod)* | 32+ char secret signing short-lived Playwright print-route tokens |
| `ALLOW_DEV_FALLBACK_SECRETS` | `false` | Set `true` **only** for local non-production smoke tests without secrets |
| `ATELIER_DB_PATH` | `./data/atelier-cv.db` | Path to the local SQLite database file |
| `APP_URL` | `http://localhost:3000` | Public origin for links, print renderer, and HTTPS `Secure` cookie detection |
| `INTERNAL_APP_URL` | *(auto-detected)* | Optional loopback origin override for Playwright PDF rendering |
| `PORT` / `API_PORT` / `HOST` | `3000` / `3001` / `0.0.0.0` | Server web port, dev API port, and bind host |
| `TRUST_PROXY_HOPS` | `0` | Number of trusted reverse-proxy hops for client IP rate limiting |
| `ENABLE_DEMO_MODE` | `true` | Set `false` to disable unauthenticated `POST /api/auth/demo` workspaces |
| `ALLOW_LOCAL_LLM` | `true` | Set `false` on multi-user public instances to block loopback/LAN LLM requests |
| `LOCAL_LLM_ALLOWED_HOSTS` | *(empty)* | Comma-separated host/IP allowlist for Local LLM targets (**required** when enabling `ALLOW_LOCAL_LLM=true` under `AUTH_MODE=accounts`) |
| `ALLOW_DEMO_SERVER_AI_KEYS` | `false` | Keeps server env AI keys disabled for ephemeral demo users unless `true` |
| `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `GEMINI_API_KEY` | *(empty)* | Optional server-side AI keys (users can also configure encrypted BYOK keys in Settings) |
| `CHROMIUM_EXECUTABLE_PATH` / `CHROME_EXECUTABLE_PATH` | *(auto-detected)* | Optional Chromium/Chrome path for Playwright PDF rendering |
| `CHROMIUM_NO_SANDBOX` | `false` | Set `true` inside containers that cannot run Chromium's user-namespace sandbox |

---

## Development Scripts

| Command | Description |
| :--- | :--- |
| `pnpm dev` | Starts Hono API (`:3001` with `tsx watch`) and Vite+ dev server (`:3000`) |
| `pnpm build` | Builds client bundle (`dist/client`) and packs server (`dist/server/index.mjs`) |
| `pnpm start` | Runs the production Hono server serving both API and static SPA on `:3000` |
| `pnpm typecheck` | Runs strict TypeScript typechecking (`tsc --noEmit`) |
| `pnpm lint` | Runs Oxlint + `<= 200`-line check + repository hygiene check |
| `pnpm check` | Runs lint + line-cap + repository hygiene checks (`vp check`) |
| `pnpm run check:lines` | Verifies every non-test `src/**/*.ts(x)` file is `<= 200` physical lines |
| `pnpm run check:hygiene` | Blocks real emails, LinkedIn URLs, secrets, local paths, private files, and image metadata |
| `pnpm run setup:hooks` | Configures `.githooks/` pre-commit & pre-push privacy guards automatically |
| `pnpm test` | Executes all Vitest unit and integration suites (`vp test run`) |
| `pnpm run test:coverage` | Runs Vitest with V8 coverage reporting |
| `pnpm run audit` | Runs `pnpm audit --audit-level=high` |

---

## Documentation

- [Desktop Apps & PWA Guide (`docs/DESKTOP_AND_PWA.md`)](docs/DESKTOP_AND_PWA.md) — Browser PWA installation, Windows/macOS/Linux Electron installers, unsigned app guide, and OS data backup paths.
- [Architecture & Contribution Guide (`docs/ARCHITECTURE.md`)](docs/ARCHITECTURE.md) — Module layout, auth/print-token flow, AI/PII pipeline, adding templates & locales.
- [Database Architecture (`docs/DATABASE.md`)](docs/DATABASE.md) — SQLite WAL setup, 13-table schema, 9 versioned migrations (`PRAGMA user_version`), and PostgreSQL equivalent DDL.
- [Self-Hosting Guide (`docs/SELF_HOSTING.md`)](docs/SELF_HOSTING.md) — Production builds, Docker Compose, GHCR images, Chromium PDF/DOCX export, reverse proxies, multi-user hardening, and Ollama/LM Studio setup.
- [Contributing (`CONTRIBUTING.md`)](CONTRIBUTING.md) · [Security Policy (`SECURITY.md`)](SECURITY.md) · [Code of Conduct (`CODE_OF_CONDUCT.md`)](CODE_OF_CONDUCT.md) · [Changelog (`CHANGELOG.md`)](CHANGELOG.md)

---

## License

AtelierCV is released under the [MIT License](LICENSE). Bundled `@fontsource` typefaces retain their respective SIL Open Font License (`OFL-1.1`) notices.

> **Template & Reference Note:** All built-in templates are original React/CSS implementations using open-source fonts. When using the visual cloner, only upload reference designs or layouts you own or are permitted to reuse.
