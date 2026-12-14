# Changelog

All notable changes to **AtelierCV** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

<!-- Release Please automatically manages upcoming version sections above [0.1.0]. -->

## [0.9.1](https://github.com/Atcoster/AtelierCV/compare/v0.9.0...v0.9.1) (2026-12-14)


### Features

* **pages:** add GitHub Pages showcase and Codespaces live runner ([#17](https://github.com/Atcoster/AtelierCV/issues/17)) ([7390949](https://github.com/Atcoster/AtelierCV/commit/7390949b352175c02aa4d34e2275b4b47e78c598))


### Bug Fixes

* **pages:** cache-bust styles and scripts on deploy ([#20](https://github.com/Atcoster/AtelierCV/issues/20)) ([7cfba03](https://github.com/Atcoster/AtelierCV/commit/7cfba038f67b3a574023a8671b5a1caee3bdd4c0))

## [0.9.0](https://github.com/Atcoster/AtelierCV/compare/v0.1.0...v0.9.0) (2026-12-14)


### Features

* initial public release of AtelierCV ([f3527eb](https://github.com/Atcoster/AtelierCV/commit/f3527eb926ebccc36204f2d0e4cb69bfe51dbff4))
* upgrade dashboard analytics, responsive mobile UI, and CI hardening ([#15](https://github.com/Atcoster/AtelierCV/issues/15)) ([c2a5f0c](https://github.com/Atcoster/AtelierCV/commit/c2a5f0c4ce1beb40293661974e1221a18826aa2b))

## [0.1.0] - 2026-12-12

### Added
- **Modern Local-First Architecture:** Single-workspace Vite+ (`vite-plus`), React 19, React Router, Tailwind CSS v4, TypeScript strict (`Zod v4.6.7`, `0` high audit vulnerabilities), Hono Node 22 server (`81` REST endpoints), built-in `node:sqlite` (`13` tables, `9` versioned `PRAGMA user_version` migrations), strict `<= 200`-line source architecture (`1,047` modular files), and `52` Vitest suites (`314` tests).
- **Data-Driven Studio Dashboard & Mobile-First Touch UI:** Clean 6-item studio navigation, **Recharts** analytics dashboard (Profile Readiness ring, Application Pipeline, ATS Score benchmark, 8-week Activity area chart), `@container`-responsive forms, `16px` mobile input floor, safe-area insets, and `44×44px` coarse-pointer touch targets across all routes.
- **Editorial CV Studio, Sandboxed HTML+CSS Templates, Local Visual Cloner & Multi-Image Fusion:** `51` built-in CV templates (`10` classic + `41` signature) across `9` categories, `30` curated WCAG AA color palettes, `32` bundled `@fontsource` fonts, sandboxed AST-verified Custom HTML+CSS templates, live split-screen editor with real-time pagination, version snapshots, free local vector cloner + pure-JS `.pdf` template rasterization (`pdfjs-dist`), Multi-Image Fusion (combining 2–4 references), Hybrid Active-AI-First cloning, and hermetic Playwright Deep Visual Polish (AI).
- **Multi-Person Career Profiles, Chrome LinkedIn Clipper & Smart Import Coach:** Unlimited person profiles per workspace with bottom-left switcher/deletion, `15` structured sections, unified CV/LinkedIn import (`.pdf`, `.docx`, `.odt`, `.txt`, LinkedIn ZIP/PDF), bundled Chrome LinkedIn Clipper extension (`extensions/ateliercv-linkedin-clipper/`), wrong-person mismatch guard, lossless merge reconciliation, and factual-guarded AI coaching.
- **Cover Letter Studio:** `16` built-in cover letter templates across `8` layout styles, custom template builder, and direct linking to CVs and job analyses.
- **Connected Application Tracker & 6 Career Tools:** Customizable Kanban pipeline, application dossier drawer with SSRF-protected vacancy URL extraction, and `6` grounded career tools (LinkedIn Optimizer, Bio Generator, Skills Gap Analyzer, Quality Checker with 1-click Auto-Fix, Interview Prep & STAR Coach, Recruiter Outreach).
- **Flexible AI Modes:** Zero-key deterministic offline mode, encrypted cloud BYOK (`OpenAI`, `Anthropic`, `Gemini`) with optional PII redaction, and Local LLM Studio (`Ollama` with optional Fast Mode, `LM Studio`, `llama.cpp`, custom OpenAI-compatible servers) supporting multimodal vision when active.
- **Exact-View PDF & 3-Mode DOCX Exports:** Paginated vector PDF export matching `<PaginatedCVSheets>` via headless Playwright Chromium with automatic `pdf-lib` fallback, plus **300 DPI Exact Visual DOCX** (`exact`), **Editable Word DOCX** (`visual`), **1-column ATS DOCX** (`ats`), `TXT`, `JSON`, and full workspace data export.
- **5-Language Internationalization:** Complete UI and document localization in English (`en`), Spanish (`es`), Dutch (`nl`), German (`de`), and French (`fr`) (`3,106` aligned keys across `6` namespaces), plus Archival Light and Slate Studio Dark themes.
- **Open-Source & Self-Hosting DevEx:** MIT License, `AUTH_MODE=local|accounts`, multi-stage Docker build with `tini` and production-only dependencies, `docker-compose.yml`, GitHub Actions CI + tag-triggered GHCR Docker publishing (`release-docker.yml`), `dev` → `main` ruleset & `CODEOWNERS` governance, `scripts/setup-github-oss.mjs`, Dependabot targeting `dev`, security hardening flags (`ENABLE_DEMO_MODE`, `ALLOW_LOCAL_LLM`, `LOCAL_LLM_ALLOWED_HOSTS`, `ALLOW_DEMO_SERVER_AI_KEYS`), and full OSS community templates.
