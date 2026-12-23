# Security policy

## Reporting a vulnerability

Please report privately through
[GitHub's private vulnerability reporting](https://github.com/AxatSachani/parkfolio/security/advisories/new),
not in a public issue. Include steps to reproduce and the version (commit) you tested. You'll get an
answer within a week; fixes are released on `main` and credited in the advisory unless you prefer
otherwise.

## Security model

Parkfolio is built for one owner running their own instance.

- **Dashboard:** every page and API except `/api/track` requires HTTP Basic sign-in
  (`DASHBOARD_USER` / `DASHBOARD_PASSWORD`), compared in constant time. Without them the app answers
  503 in production. Serve it over HTTPS only (Cloudflare Tunnel or a TLS reverse proxy); Basic auth
  over plain HTTP exposes the password.
- **Cross-site requests:** browsers attach saved Basic credentials to requests from other sites, so
  writes are refused unless they are same-origin (`Sec-Fetch-Site`, or `Origin` against the host)
  and JSON (`lib/request-guard.ts`).
- **Collector (`/api/track`):** public by design. It accepts events only for published sites, only
  from that site's own origin (or its `pages.dev` address), validates the payload, caps its size at
  16 KB, drops common bots and rate-limits per site and client (60 events a minute, 4 inquiries an
  hour). The site key is visible in page source and is not a secret, and a direct client can forge
  `Origin`, so analytics and inquiries can be spammed but not used to read or change anything.
  Rate limits use `CF-Connecting-IP` / `X-Forwarded-For`, which are only trustworthy behind Cloudflare
  or a proxy that sets them; put the collector behind Cloudflare.
- **Generated pages:** static HTML with all user text escaped and JSON-LD encoded so it can't close
  its `<script>` tag. Footer links allow only `https:` and `mailto:`.
- **Secrets:** Cloudflare credentials and the tracking secret are server-side environment variables;
  they are never sent to the browser or written into revisions. Containers run as an unprivileged user.

## In scope

The dashboard, its API, the collector, the generated pages, the deployment worker, the Dockerfile
and Compose file.

## Out of scope

Your Cloudflare account and zone settings, the security of the host you run it on, spam inquiries
that pass the checks above (adding Turnstile is tracked as an issue), and attacks that need the
owner's password.

## What's stored

PostgreSQL holds domains, their content and revisions, deployments, aggregate daily metrics, daily
visitor hashes and inquiries (buyer name, email and message). Redis holds the publish queue and
short-lived rate-limit counters. Back up PostgreSQL yourself; nothing is sent anywhere except the
generated pages to Cloudflare.
