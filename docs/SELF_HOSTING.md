# Self-Hosting AtelierCV

AtelierCV is designed for straightforward self-hosting on a personal machine, home server, NAS, or VPS with zero external database servers required. *(Prefer a 1-click browser install or native Windows/macOS/Linux installer? See [Desktop Apps & PWA Guide](DESKTOP_AND_PWA.md).)*

---

## 1. Docker Compose (Recommended)

The repository includes a multi-stage `Dockerfile` (Node 22 slim, production-only `node_modules`, Chromium + Liberation/Noto fonts, `tini` PID 1 entrypoint, non-root `USER node`, `/api/health` healthcheck) and a ready-to-use `docker-compose.yml`. Tagged releases (`v*`) also publish pre-built images to GitHub Container Registry (`ghcr.io/atcoster/ateliercv:latest`) via [`.github/workflows/release-docker.yml`](../.github/workflows/release-docker.yml).

1. **Create your `.env` file:**
   ```bash
   cp .env.example .env
   ```

2. **Generate required production secrets** (each must be at least 32 characters and must not start with placeholder prefixes like `replace-with-` or `change-me-`):
   ```bash
   openssl rand -hex 32   # -> SESSION_SECRET
   openssl rand -hex 32   # -> APP_ENCRYPTION_KEY
   openssl rand -hex 32   # -> PRINT_TOKEN_SECRET
   ```
   > **Fail-fast boot protection:** In production (`NODE_ENV=production`), the server validates all three secrets on startup (`src/lib/security/startup-check.ts`) and exits immediately if any secret is missing, shorter than 32 characters, or uses a placeholder prefix.

3. **Start the container:**
   ```bash
   docker compose up -d --build
   ```

4. **Verify health:**
   ```bash
   curl http://127.0.0.1:3000/api/health
   ```

### Persistent Data & Backups
- Mount `./data:/app/data` (configured in `docker-compose.yml`).
- The SQLite database (`./data/atelier-cv.db`, plus `-wal`/`-shm` sidecars) and uploaded assets (`./data/uploads/`) all live inside `./data`.
- To back up cleanly while running in WAL mode, use SQLite's online backup or stop the container briefly and archive `./data/`.

---

## 2. Bare-Metal Node.js Production Build

Requires **Node.js `>= 22.13.0`** and **`pnpm`**.

```bash
pnpm install --frozen-lockfile
pnpm build
```

This produces:
- `dist/client/` — static SPA assets served by Hono with immutable cache headers on `/assets/*`.
- `dist/server/index.mjs` — bundled Hono production server.

Start with production environment variables set (`.env` or process environment):

```bash
NODE_ENV=production \
APP_URL=https://cv.example.com \
SESSION_SECRET=... \
APP_ENCRYPTION_KEY=... \
PRINT_TOKEN_SECRET=... \
pnpm start
```

---

## 3. PDF Export: Playwright Chromium vs `pdf-lib` Fallback

AtelierCV uses a two-tier PDF export engine (`src/lib/export/pdf-exporter.ts`):

1. **Primary (`X-Export-Engine: playwright` / `exact-visual`):** Headless Chromium renders paginated `/print/cv/:id` or `/print/cover-letter/:id` sheets using the exact React renderer and bundled offline `@fontsource` fonts, giving pixel-accurate PDF output and **Exact Visual DOCX** exports for all 51 CV templates, custom HTML+CSS templates, and 16 cover letter templates. Playwright Chromium also powers optional **Deep Visual Polish (AI)** calibration on `/print/template-preview/:token` (guarded by loopback-only routing and a 1-slot semaphore so exports stay responsive).
2. **Fallback (`X-Export-Engine: pdf-lib-fallback` / `editable-visual-fallback`):** If no Chromium/Chrome binary is detected on the host, AtelierCV automatically generates a clean structured `pdf-lib` PDF or editable table-based Word `.docx` so exports never fail.

### Configuring Chromium on Bare Metal
- AtelierCV automatically searches standard browser executable paths across your OS:
  - **Windows:** Google Chrome, Microsoft Edge
  - **macOS:** Google Chrome, Microsoft Edge, Brave Browser, Arc, Chromium
  - **Linux:** `/usr/bin/google-chrome`, `/usr/bin/chromium`, `/usr/bin/chromium-browser`, `/usr/bin/microsoft-edge`
- If your browser lives in a custom location, point `CHROMIUM_EXECUTABLE_PATH` (or `CHROME_EXECUTABLE_PATH`) to the binary (e.g., `/usr/bin/chromium` or `/Applications/Brave Browser.app/Contents/MacOS/Brave Browser`).
- Inside Docker containers without user-namespace sandboxing, set `CHROMIUM_NO_SANDBOX=true` (already configured in the `Dockerfile` runner stage). Leave it `false` on standard desktop/server hosts so Chromium's sandbox stays active.
- If your container or reverse proxy uses a non-default internal port, set `INTERNAL_APP_URL=http://127.0.0.1:3000` so Playwright reaches the local Hono server directly over loopback.

---

## 4. Reverse Proxy, HTTPS & Rate Limiting

When running behind Nginx, Caddy, Traefik, or Cloudflare Tunnel:

1. Set **`APP_URL=https://cv.example.com`** so `atelier_session` cookies are marked `Secure` and `Strict-Transport-Security` (HSTS) is enabled on HTTPS responses. (Local HTTP self-hosting on `http://localhost:3000` does not emit HSTS.)
2. Set **`TRUST_PROXY_HOPS`** to the exact number of trusted proxies in front of AtelierCV (typically `1` for a single Nginx/Caddy reverse proxy). This ensures rate limiting (`src/server/route-helpers.ts`) reads the true client IP from `X-Forwarded-For` without letting clients spoof it.
3. Forward `Host`, `X-Forwarded-For`, and `X-Forwarded-Proto` headers from your reverse proxy.
4. Keep proxy upload limits at `>= 26m` (e.g., Nginx `client_max_body_size 26m;`) to support LinkedIn ZIP imports (up to 25 MB) and profile photo uploads (Hono enforces 26 MB on upload/import routes and 2 MB on standard JSON routes).

---

## 5. Single-User vs Multi-User Hardening

AtelierCV supports both private single-user instances and shared multi-user deployments. Tune these environment flags to match your threat model:

| Setting | Private Single-User / Home LAN | Public / Shared Multi-User Server |
| :--- | :--- | :--- |
| `AUTH_MODE` | `local` (only on `HOST=127.0.0.1`, or with `ALLOW_UNAUTHENTICATED_LAN_LOCAL=true`) | **`accounts`** (production/Docker default; required email/password auth & session isolation) |
| `ENABLE_DEMO_MODE` | `true` (optional quick sandbox) | **`false`** (disables unauthenticated `POST /api/auth/demo`) |
| `ALLOW_LOCAL_LLM` | `true` (connect Ollama / LM Studio) | **`false`** (blocks probing localhost/LAN ports; if `true` under `accounts`, `LOCAL_LLM_ALLOWED_HOSTS` is required) |
| `LOCAL_LLM_ALLOWED_HOSTS` | *(empty or e.g. `host.docker.internal`)* | **Required** comma-separated host allowlist if `ALLOW_LOCAL_LLM=true` under `AUTH_MODE=accounts` |
| `ALLOW_DEMO_SERVER_AI_KEYS` | `false` | **`false`** (prevents demo users from consuming server `OPENAI_API_KEY`/`ANTHROPIC_API_KEY`/`GEMINI_API_KEY`) |
| `TRUST_PROXY_HOPS` | `0` (direct) or `1` (behind proxy) | Exact proxy hop count (`1`, `2`, ...) |

---

## 6. Connecting Local LLMs (Ollama, LM Studio, llama.cpp)

1. Start your local server:
   - **Ollama:** `ollama serve` (default `http://localhost:11434`)
   - **LM Studio:** Enable the Local Server (default `http://localhost:1234`)
   - **llama.cpp (`llama-server`):** default `http://localhost:8080`
2. In AtelierCV, open **AI Brain** (sidebar status pill or **Settings → AI Brain**), choose **Local LLM**, select your preset, and click **Fetch Models** / **Test & Activate Local LLM**.
3. **If AtelierCV runs in Docker and Ollama runs on the Docker host:**
   - Uncomment `extra_hosts: ["host.docker.internal:host-gateway"]` in `docker-compose.yml`.
   - Bind Ollama on the host to listen for container traffic (e.g., `OLLAMA_HOST=0.0.0.0:11434`, restricted by host firewall to Docker/LAN).
   - Set `ALLOW_LOCAL_LLM=true` and `LOCAL_LLM_ALLOWED_HOSTS=host.docker.internal` in `.env` (required under `AUTH_MODE=accounts`!).
   - Set the Local LLM base URL in AtelierCV to `http://host.docker.internal:11434`.
