# Contributing to Parkfolio

Thanks for helping. Parkfolio is a small, single-owner app: a Next.js dashboard that publishes static
for-sale pages to Cloudflare Pages and collects their visits and inquiries. Changes should keep it
simple to self-host and safe to expose.

## How changes get in

1. Open an issue first for anything bigger than a small fix, so we can agree on the approach.
   Issues labelled `good first issue` are ready to pick up; comment on one to claim it.
2. Fork the repository, create a branch, and keep the PR to one focused change.
3. Run the checks below, fill in the PR template, and add before/after screenshots for UI or theme
   changes (example domains only).
4. CI must pass (`app`, `image`, `secrets`). The maintainer reviews every PR; only the maintainer can
   approve and merge into `main`, and merges are squashed.

## Local setup

```sh
pnpm install
cp .env.example .env.local          # local PostgreSQL and Redis, any dashboard password
pnpm db:generate && pnpm db:deploy
pnpm dev                            # http://localhost:3000
pnpm worker                         # only needed for publishing
```

Or run everything with `docker compose up --build`. Publishing needs a Cloudflare account; please test
it with your own, and never paste account ids or tokens into issues.

## Checks

```sh
pnpm typecheck
pnpm test
pnpm build
tests/smoke.sh   # end to end, against a running app (see the header of the script)
```

## Project rules

- **Generated pages stay static and self-contained.** No third-party scripts, fonts, analytics or
  CDNs in `lib/site-html.ts`. Every user-supplied value is escaped (`escapeHtml`, `safeJson`); add a
  test in `tests/site-html.test.ts` when you add a field.
- **The dashboard stays private.** Every route except `/api/track` requires the owner's sign-in, and
  writes must keep passing `lib/request-guard.ts` (same-origin, JSON). Don't add CORS to dashboard APIs.
- **The collector stays strict.** `/api/track` checks the site key, the page's origin, the payload
  schema, the size and the rate limit. Loosen none of them without a discussion in an issue.
- **Privacy.** Don't store IP addresses, full user agents or anything that identifies a visitor across
  days. Analytics stay aggregate.
- **Database changes** go in a new migration (`pnpm db:migrate --name …`). Never edit a migration that
  has been released.
- **No secrets or personal data** in code, fixtures, logs or screenshots: no tokens, account ids, site
  keys or real buyer details. Use `example.com` addresses.
- **Code style:** TypeScript strict mode, small focused functions, comments that explain *why*. Match
  the formatting of the file you're editing.

## Reporting security problems

Please don't open a public issue. Use [private vulnerability reporting](https://github.com/AxatSachani/parkfolio/security/advisories/new);
see [SECURITY.md](SECURITY.md).
