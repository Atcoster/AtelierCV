# AtelierCV LinkedIn Clipper (Chrome / Edge / Brave / Arc / Firefox)

Zero-cost local-first browser extension with **Deep Capture** that reads your complete open LinkedIn profile — all jobs, full descriptions, education, all skills, certifications, languages, projects, volunteering, contact info (email/phone/websites), and profile photo — directly into your AtelierCV studio (`http://localhost:3000/profile` or your self-hosted HTTPS URL).

Supports **Windows, macOS, and Linux** across **Chrome, Brave, Arc, Edge, Vivaldi**, and **Firefox (`121+`)**.

---

## Installation (30 seconds)

### Chrome, Brave, Arc, Edge & Vivaldi (Windows, macOS & Linux)
1. Open your browser's extension page (`chrome://extensions`, `brave://extensions`, `arc://extensions`, `vivaldi://extensions`, or `edge://extensions`).
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select this folder: `extensions/ateliercv-linkedin-clipper`.
4. *(If updating from an older local version, click the **Reload (↻)** icon on the extension card.)*

### Firefox `121+` (Windows, macOS & Linux)
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…** and select `extensions/ateliercv-linkedin-clipper/manifest.json`.
3. On your first click of **Send Profile to AtelierCV**, approve the Firefox host-permission prompt for LinkedIn and your AtelierCV origin.

### Safari on macOS
Safari does not load unpacked Chromium/Firefox WebExtensions directly. If you normally browse in Safari on macOS, use **Chrome, Brave, Arc, Edge, or Firefox** for 1-click extension clipping, or use AtelierCV's built-in **Bookmarklet** or **LinkedIn PDF / ZIP** import in `/profile`.

---

## Usage & Deep Capture
1. Open your signed-in LinkedIn profile page (`/in/...`).
2. Click the **AtelierCV Clipper** extension icon, keep **Deep Capture (100% Data)** checked (or uncheck for fast current-page capture), and click **Send Profile to AtelierCV**.
3. The extension auto-scrolls the page, safely expands `...more` / `...see more` sections, quietly reads your Contact Info modal and any `"Show all …"` `/details/*` sub-pages in one temporary background tab, captures your profile photo, closes the background tab cleanly, and opens `/profile` inside AtelierCV.
4. AtelierCV opens a prominent **Receiving LinkedIn Profile** progress modal (with a live elapsed timer and a **Cancel** button). Empty profiles auto-apply and auto-name cleanly; existing profiles show the smart **Reconciliation** preview so nothing is overwritten by accident.
