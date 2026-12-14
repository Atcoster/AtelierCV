# Desktop Installers (Windows, macOS, Linux) & Installable Web App (PWA)

AtelierCV can run as an **installable browser app (PWA)** with zero extra downloads, or as a **standalone desktop app** (`.exe`, `.dmg`, `.AppImage`, `.deb`) with built-in Node 22 SQLite and built-in Chromium PDF printing.

---

## Option 1: Install as a Web App (PWA — Zero Warnings, Fastest)

When running AtelierCV locally (`pnpm build && pnpm start` on `http://localhost:3000`) or on your own HTTPS server:

- **Chrome / Edge / Brave / Arc (Windows, macOS & Linux):** Click the **Install AtelierCV** icon in the right side of the address bar (or browser menu → *Install AtelierCV*).
- **Safari on macOS (`Sonoma` / `Sequoia`+):** Open the page in Safari → **File → Add to Dock…**
- **iOS / Android:** Open the share/browser menu → **Add to Home Screen**.

### Privacy Guarantee in the Service Worker (`public/sw.js`)
The PWA service worker only caches static app shell assets (`/assets/*`, icons, manifest). Requests under `/api/*` and `/print/*` **always bypass the cache** so your local SQLite records, auth cookies, and signed print tokens stay strictly server-backed.

---

## Option 2: Desktop Installers (Windows `.exe`, macOS `.dmg`, Linux `.AppImage` / `.deb`)

The desktop app wraps AtelierCV inside Electron (with Node 22+ built-in `node:sqlite` and built-in Chromium `printToPDF`) so non-technical users can double-click and start immediately with **no Node.js, pnpm, or Docker required**.

### Highlights
- **Built-in Pixel-Exact PDF Export:** Uses Electron's bundled Chromium directly (no external Chrome required, even on Safari-only Macs).
- **Works with the LinkedIn Clipper Extension:** Automatically binds `127.0.0.1:3000` when free (or picks an open loopback port if `3000` is busy) so the browser extension sends your LinkedIn profile straight into the desktop app.
- **Zero `.env` Setup:** Generates strong local 32-byte encryption & session secrets automatically on first launch (`secrets.json`, `0600` permissions).

### Where Your Data Lives (Backups)
All CVs, profiles, uploaded photos, and auto-generated local secrets are stored in your OS user-data folder (never overwritten by app updates):

| OS | Local Database & Uploads Path |
| :--- | :--- |
| **Windows** | `%APPDATA%\AtelierCV\data\` (`atelier-cv.db`, `uploads/`) |
| **macOS** | `~/Library/Application Support/AtelierCV/data/` |
| **Linux** | `~/.config/AtelierCV/data/` |

### Opening Unsigned Open-Source Builds (macOS & Windows)
Open-source community builds built on GitHub Actions are **unsigned** unless you add paid Apple/Windows signing certificates to repository secrets:

- **macOS (`"AtelierCV cannot be opened because the developer cannot be verified"`):**
  1. Drag `AtelierCV.app` into **Applications** from the `.dmg`.
  2. **Right-click** `AtelierCV.app` → click **Open** → confirm **Open** (or open **System Settings → Privacy & Security** → click **Open Anyway**).
- **Windows (`"Windows protected your PC"` / SmartScreen):**
  1. Double-click `AtelierCV-Setup-*.exe` (or `AtelierCV-Portable-*.exe`).
  2. Click **More info** → **Run anyway**.

---

## Building Desktop Installers

### Automated Multi-OS Builds (GitHub Actions & Release Please)
[`.github/workflows/release-please.yml`](../.github/workflows/release-please.yml) watches the **`main` branch only**:
1. When you merge `feat:` or `fix:` commits into `main`, Release Please opens or updates one clean **Release PR** bumping `package.json`, `desktop/package.json`, `extensions/ateliercv-linkedin-clipper/manifest.json`, and `CHANGELOG.md`.
2. Merging that Release PR automatically creates the `vX.Y.Z` tag and GitHub Release, then invokes [`.github/workflows/release-desktop.yml`](../.github/workflows/release-desktop.yml) and [`.github/workflows/release-docker.yml`](../.github/workflows/release-docker.yml) to build and attach **Windows (`.exe`)**, **macOS (`arm64` + `x64` `.dmg` & `.zip`)**, and **Linux (`.AppImage` & `.deb`)** installers plus publish the GHCR Docker image.
3. **One-time GitHub settings:** Enable **Settings → Actions → General → Workflow permissions → Allow GitHub Actions to create and approve pull requests**, and ensure repository admins can approve/bypass status checks on Release PRs opened with `GITHUB_TOKEN` (already configured in `.github/rulesets/main-protection.json`).

You can also trigger `.github/workflows/release-desktop.yml` manually anytime via **Actions → Build Desktop Installers → Run workflow**, or by pushing any `v*` tag directly.

### Building Locally
Run on the target OS you want to package for:

```bash
# Install Electron tooling once inside desktop/
npm --prefix desktop install

# Run the desktop app directly from source
npm --prefix desktop start

# Or build native installers into desktop/release/
npm --prefix desktop run dist:win     # Windows (.exe installer + portable)
npm --prefix desktop run dist:mac     # macOS (.dmg + .zip for Apple Silicon & Intel)
npm --prefix desktop run dist:linux   # Linux (.AppImage + .deb)
```
