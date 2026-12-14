## Summary

<!-- Describe what this PR changes and why. Link related issues below. -->

Closes #

## Type of Change

- [ ] Bug fix (non-breaking change fixing an issue)
- [ ] New feature (non-breaking change adding functionality)
- [ ] Refactor / code quality / performance improvement
- [ ] Documentation / i18n update
- [ ] Security hardening / dependency update

## Verification Checklist

- [ ] `pnpm typecheck` passes with zero errors
- [ ] `pnpm lint` passes (or note environment limitations)
- [ ] `pnpm test` passes with new/updated tests covering the change
- [ ] `pnpm build` succeeds cleanly
- [ ] Any user-facing strings are localized across all 5 locales (`en`, `es`, `nl`, `de`, `fr`)
- [ ] Any SQLite schema changes include an idempotent migration in `src/lib/db/migrations.ts` and update `docs/DATABASE.md`
- [ ] No secrets, `.env` files, or local SQLite databases are committed

## Screenshots / Notes (if UI changed)

<!-- Include light & dark mode screenshots for visual/layout changes. -->
