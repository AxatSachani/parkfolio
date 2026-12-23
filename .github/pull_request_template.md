## What and why

<!-- One focused change per PR. Link the issue: "Closes #123". -->

## How I checked it

- [ ] `pnpm typecheck`, `pnpm test` and `pnpm build` pass
- [ ] Ran it locally (`docker compose up --build`, or `pnpm dev` + `pnpm worker`) and looked at the change
- [ ] API change: `tests/smoke.sh` passes against a running app
- [ ] Screenshots for UI or theme changes (before / after), with example domains only

## Project rules (CONTRIBUTING.md): tick what applies

- [ ] Generated pages stay static: no third-party scripts, fonts or trackers; user text is escaped
- [ ] Dashboard APIs stay behind sign-in and keep refusing cross-site writes (`lib/request-guard.ts`)
- [ ] `/api/track` stays the only public route and keeps its origin, key and rate-limit checks
- [ ] Schema change: a new migration in `prisma/migrations/` (existing migrations are never edited)
- [ ] No secrets, Cloudflare ids, site keys or buyer data in code, fixtures, logs or screenshots
