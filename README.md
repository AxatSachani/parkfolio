<p align="center">
  <img src="public/logo.svg" width="72" alt="Parkfolio logo">
</p>

<h1 align="center">Parkfolio</h1>

<p align="center">
  <b>Self-hosted for-sale pages, visitor analytics and buyer inquiries for your domain portfolio.</b><br>
  Give every parked domain a fast landing page on Cloudflare Pages, see who visits, and answer offers from one inbox.
</p>

<p align="center">
  <a href="https://github.com/AxatSachani/parkfolio/actions/workflows/ci.yml"><img src="https://github.com/AxatSachani/parkfolio/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue" alt="License: Apache-2.0"></a>
  <img src="https://img.shields.io/badge/Next.js-16-black" alt="Next.js 16">
  <img src="https://img.shields.io/badge/PostgreSQL-17-336791" alt="PostgreSQL 17">
</p>

![Parkfolio dashboard: portfolio overview with domains, visitors, inquiries and recent activity](docs/images/overview.png)

If you own domains you aren't using, each one should say "this name is for sale" and give buyers
a way to reach you. Marketplace landers do that, but they take a commission, show their branding and
keep the buyer's details. Parkfolio is the self-hosted version: you write the page, it is published to
your own Cloudflare account on the domain itself, visits are counted without cookies or third-party
trackers, and buyer messages land in your own database.

## Features

- **For-sale landing pages.** Six themes (Luxe, Launch, Editorial, Prism, Mono, Botanical). Edit the
  sections, their order and visibility, the asking price, contact details and footer, and see a live
  preview before you publish.
- **SEO built in.** Title, description and social tags, keywords, canonical URL, `robots.txt`, a
  sitemap and schema.org `Product`/`Offer` JSON-LD (or your own) on every page.
- **One-click publishing to Cloudflare Pages.** Each domain gets its own Pages project and custom
  domain. A background worker builds the static page and uploads it with Wrangler.
- **Version history.** Every save is a revision; restoring an old one creates a new revision, so
  nothing is lost.
- **Privacy-friendly analytics.** Daily page views by country, traffic source, device and path,
  plus unique visitors counted with a daily HMAC. No cookies, no raw IP addresses stored, no
  third-party scripts on the generated pages.
- **Buyer inquiry inbox.** The page's contact form posts to your dashboard, with origin and key
  checks, bot filtering and rate limits. Mark messages replied or archived.
- **Yours to run.** Docker Compose with PostgreSQL and Redis, one sign-in for the owner, no
  external services besides Cloudflare.

## Screenshots

| Edit a listing | Analytics |
|---|---|
| ![Domain editor with theme, price, keywords and page sections](docs/images/editor.png) | ![Analytics: page views over time, traffic sources, countries and devices](docs/images/analytics.png) |
| **Buyer inquiries** | **Themes** |
| ![Inquiry inbox with buyer messages and reply, mark replied and archive actions](docs/images/inquiries.png) | ![Theme catalog with six for-sale page designs](docs/images/themes.png) |

Generated pages (Luxe, Mono and Prism themes):

![Three generated domain-for-sale landing pages](docs/images/listing-pages.png)

## How it works

```mermaid
flowchart LR
  You[You] -->|sign in| Dashboard[Next.js dashboard + API]
  Dashboard --> DB[(PostgreSQL)]
  Dashboard -->|publish job| Queue[(Redis / BullMQ)]
  Queue --> Worker[Deployment worker]
  Worker -->|static page via Wrangler| Pages[Cloudflare Pages: one project per domain]
  Buyer[Visitor] --> Pages
  Pages -->|page views, inquiries| Collector["/api/track"]
  Collector --> DB
```

The dashboard is a Node.js app (Next.js, Prisma, PostgreSQL, Redis). Only the generated listing pages
are static and live on Cloudflare. `/api/track` is the one public route: the pages send page views and
inquiry-form messages there, so it must be reachable over HTTPS (see
[Making the collector public](#making-the-collector-public)).

## Getting started

You need Docker with Compose, or Node.js 22.18+ with pnpm and your own PostgreSQL and Redis.
Publishing also needs a Cloudflare account; everything else works without one.

```sh
git clone https://github.com/AxatSachani/parkfolio.git
cd parkfolio
cp .env.example .env      # then fill in the values (see Configuration)
docker compose up --build
```

Open <http://localhost:3000> and sign in with `DASHBOARD_USER` / `DASHBOARD_PASSWORD`. The app applies
database migrations when it starts. Compose runs four containers: PostgreSQL, Redis, the dashboard and
the deployment worker. The dashboard port is bound to `127.0.0.1` only.

<details>
<summary>Run without Docker</summary>

```sh
pnpm install
cp .env.example .env.local   # point DATABASE_URL and REDIS_URL at your own services
pnpm db:generate
pnpm db:deploy               # apply migrations
pnpm dev                     # dashboard on http://localhost:3000
pnpm worker                  # in a second terminal: the deployment worker
```

</details>

## Configuration

All settings are environment variables. Copy `.env.example` to `.env` and never commit the result.

| Variable | Required | What it is |
|---|---|---|
| `DASHBOARD_USER`, `DASHBOARD_PASSWORD` | yes | The owner's sign-in. Use a long random password. In production every page answers 503 until both are set. |
| `DASHBOARD_OWNER_NAME` | no | Your name, shown in the profile menu. |
| `POSTGRES_PASSWORD` | Compose | Password for the bundled PostgreSQL container. |
| `DATABASE_URL` | yes | PostgreSQL connection string (Compose sets this for you). |
| `REDIS_URL` | yes | Redis for the publish queue and rate limits (Compose sets this for you). |
| `TRACKING_HASH_SECRET` | yes | Random secret (32+ characters) for visitor and rate-limit hashes: `openssl rand -hex 32`. |
| `TRACKING_API_URL` | to publish | Public HTTPS URL of `/api/track`, for example `https://parkfolio.example.com/api/track`. |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | to publish | Account id and an API token with **Account → Cloudflare Pages → Edit**. Stays on the server. |
| `CLOUDFLARE_PAGES_PROJECT_PREFIX` | no | Prefix for the Pages project names (default `domain`). |
| `PARKFOLIO_PORT` | no | Host port for Compose (default `3000`). |

## Publishing a domain

1. Add the domain as a zone in the Cloudflare account above, and point the registrar's nameservers
   to Cloudflare. Wait until the zone is active.
2. In Parkfolio, add the domain, pick a theme, fill in the content, SEO and footer tabs, and preview.
3. Click **Publish**. The worker creates a Pages project for the domain, uploads the page and attaches
   the custom domain. Cloudflare then validates it and issues the certificate, which can take a few
   minutes.
4. Edit and publish again whenever you like. The live page keeps collecting visits and inquiries
   while you edit.

[docs/cloudflare.md](docs/cloudflare.md) covers the token, what each step does and what to do when a
deployment fails.

## Making the collector public

Published pages run on your domains, so they need to reach `/api/track` over HTTPS. Common options:

- **Cloudflare Tunnel** (`cloudflared`) from the machine running Parkfolio to a hostname such as
  `parkfolio.example.com`. No open ports, and Cloudflare supplies the visitor country.
- A **reverse proxy** (Caddy, nginx, Traefik) with TLS on a server. Pass the original `Host` (or
  `X-Forwarded-Host`) through.

The dashboard behind that hostname still requires your sign-in. For a second layer, put
[Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/policies/access/) in front of
everything except `/api/track`.

## Privacy and data

- **Stored per domain and day:** page views by country, source (direct, search, social, referral),
  device type and path. Unique visitors are an HMAC of a random browser id, the domain and the day,
  so they can't be linked across days or sites.
- **Not stored:** IP addresses (used briefly for rate limits, as a keyed hash), full user agents,
  cookies.
- **Inquiries** keep what the buyer typed: name, email and message.
- **Generated pages** load nothing from third parties. The dashboard itself loads its fonts from
  Google Fonts.

See [SECURITY.md](SECURITY.md) for the security model and how to report a vulnerability.

## Development

```sh
pnpm typecheck   # Prisma client + TypeScript
pnpm test        # unit tests (node:test)
pnpm build
BASE_URL=http://127.0.0.1:3000 DASHBOARD_USER=… DASHBOARD_PASSWORD=… DATABASE_URL=… tests/smoke.sh
```

`tests/smoke.sh` runs end to end against a running app: sign-in, cross-site write refusal, creating
and editing a domain, page views and inquiries. CI runs all of the above against PostgreSQL and Redis,
builds the Docker image and scans for secrets.

## Contributing

Issues and pull requests are welcome; [CONTRIBUTING.md](CONTRIBUTING.md) explains the rules and the
review flow. Good starting points are labelled
[`good first issue`](https://github.com/AxatSachani/parkfolio/labels/good%20first%20issue).

## License

[Apache-2.0](LICENSE).
