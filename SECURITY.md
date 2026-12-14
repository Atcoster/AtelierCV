# Security Policy

## Supported Versions

AtelierCV is actively maintained on the `main` branch and its latest tagged release.

| Version | Supported |
| --- | --- |
| `0.9.x` / Latest release (`main`) | Yes |

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

Instead, submit a private report via **GitHub Security Advisories**:
- `https://github.com/Atcoster/AtelierCV/security/advisories/new`

Please include:
- A clear description of the vulnerability and potential impact
- Step-by-step reproduction instructions or a minimal proof of concept
- Affected file paths, API endpoints, or deployment configurations (local vs Docker)
- Any suggested fix or mitigation

### Response Timeline

- **Initial acknowledgment:** within 3 business days
- **Triage & severity assessment:** within 7 business days
- **Coordinated disclosure:** once a fix is verified and released, we will credit the reporter (unless anonymity is requested)

## Security Architecture Highlights

AtelierCV is designed with defense-in-depth for self-hosted career data:
- **Fail-closed production secrets:** `SESSION_SECRET`, `APP_ENCRYPTION_KEY`, and `PRINT_TOKEN_SECRET` (32+ characters, rejecting placeholder prefixes) are enforced at server startup when `NODE_ENV=production`.
- **Authentication & tenant isolation:** `scrypt` password hashing, HMAC-signed HTTP-only session cookies, short-lived scoped print tokens, and parameterized `node:sqlite` queries scoped by `user_id`.
- **Encrypted BYOK storage:** User-supplied cloud and local LLM API keys are encrypted at rest with AES-256-GCM.
- **SSRF & upload protections:** External vacancy URL fetching validates DNS/IP ranges and blocks private/metadata addresses; Local LLM requests block redirects (`redirect: 'manual'`) and bound response sizes; Playwright visual polish calibration (`/api/templates/custom/polish`) enforces strict loopback-only page routing and a 1-slot semaphore; uploads validate MIME types, magic bytes, and file size limits.
- **HTTP hardening:** Strict Content-Security-Policy (without `'unsafe-inline'` scripts in production), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, request body size limits, and per-route rate limiting.

## Self-Hosting Hardening: Single-User vs. Multi-User Deployments

AtelierCV works out of the box for personal/single-user self-hosting, and exposes explicit environment gates for public or multi-user instances:

### Single-User / Trusted LAN Self-Hosting (Default)
- Generate three distinct 32+ character secrets (`openssl rand -hex 32`) for `SESSION_SECRET`, `APP_ENCRYPTION_KEY`, and `PRINT_TOKEN_SECRET`.
- `ALLOW_LOCAL_LLM=true` lets you connect to Ollama, LM Studio, or llama.cpp on localhost or your LAN. Optionally restrict targets with `LOCAL_LLM_ALLOWED_HOSTS=localhost,127.0.0.1,host.docker.internal`.
- Keep `ALLOW_DEV_FALLBACK_SECRETS=false` in production.

### Public or Multi-User Deployments (Recommended Flags)
Set the following environment variables before exposing AtelierCV to untrusted users:

```bash
AUTH_MODE=accounts
ENABLE_DEMO_MODE=false
ALLOW_LOCAL_LLM=false
ALLOW_DEMO_SERVER_AI_KEYS=false
TRUST_PROXY_HOPS=1
APP_URL=https://cv.example.com
```

- **`AUTH_MODE=accounts`**: Switches from zero-login local mode to multi-user email/password authentication with strict `401` enforcement across protected API routes.
- **`ENABLE_DEMO_MODE=false`**: Disables `POST /api/auth/demo` so anonymous visitors cannot spin up ephemeral accounts or trigger Chromium PDF exports without registering.
- **`ALLOW_LOCAL_LLM=false`**: Prevents untrusted users from probing loopback or RFC1918 LAN endpoints through Local LLM discovery/test endpoints. If you need a specific internal LLM host in a team setup, set `ALLOW_LOCAL_LLM=true` with a strict `LOCAL_LLM_ALLOWED_HOSTS` allowlist.
- **`ALLOW_DEMO_SERVER_AI_KEYS=false`**: Prevents ephemeral demo sessions from consuming operator-funded `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, or `GEMINI_API_KEY` credentials.
- **`TRUST_PROXY_HOPS`**: Set to the exact number of reverse proxies in front of AtelierCV (e.g., `1` for Nginx/Caddy/Traefik) so IP-based rate limiting and HTTPS detection work accurately.
- **HTTPS & HSTS**: Terminate TLS at your reverse proxy and set `APP_URL=https://...` so `Secure` session cookies and `Strict-Transport-Security` headers activate automatically.
