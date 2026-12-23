# Publishing to Cloudflare Pages

Each domain in Parkfolio is published as its own Cloudflare Pages project: a static `index.html`,
`robots.txt` and `sitemap.xml`, served on the domain itself. The dashboard and the deployment worker
run on your machine or server; only the generated pages live on Cloudflare.

## 1. Create an API token

In the Cloudflare dashboard, go to **My Profile → API Tokens → Create Token → Custom token** and give
it one permission:

| Scope | Resource | Access |
|---|---|---|
| Account | Cloudflare Pages | Edit |

Limit it to the account that holds your domains. Put the token in `CLOUDFLARE_API_TOKEN` and the
account id (shown on the account's overview page) in `CLOUDFLARE_ACCOUNT_ID`, in `.env` for both the
dashboard and the worker. Restart them after changing it.

## 2. Move each domain to Cloudflare

Add the domain as a zone in **the same account** and change the nameservers at your registrar to the
two Cloudflare gives you. Wait until the zone shows as active before publishing; until then,
attaching the custom domain can fail.

## 3. Publish

Click **Publish** on a domain. The dashboard records a deployment and queues it; the worker then:

1. Loads the revision you published, renders the page with its theme and writes `index.html`,
   `robots.txt` and `sitemap.xml` to a temporary folder.
2. Creates the Pages project if it doesn't exist yet. Its name is
   `<prefix>-<domain>-<hash>`, for example `domain-example-com-1a2b3c4d5e`.
3. Uploads the folder with `wrangler pages deploy` to the project's `main` branch.
4. Attaches the domain to the project, then marks the deployment and the domain **Live**.

The page is reachable on its `*.pages.dev` address right away and on the domain once Cloudflare has
validated it and issued a certificate, usually within minutes.

Publishing again uploads a new build to the same project. The previous build stays in the project's
deployment history on Cloudflare, and every revision stays in Parkfolio.

## When a deployment fails

The error is shown on the domain and stored on the deployment. The worker makes three attempts,
with a growing delay between them, before giving up.

| Message | What to check |
|---|---|
| `Cloudflare or analytics environment is incomplete.` | `CLOUDFLARE_*`, `TRACKING_API_URL` and `TRACKING_HASH_SECRET` are set **for the worker**, not just the dashboard. |
| `Cloudflare could not verify the Pages project (400/403)` | The account id is wrong, or the token lacks *Cloudflare Pages: Edit* on that account. |
| `Cloudflare could not create the Pages project` | Project limit reached on the account, or a name clash with an existing project. |
| `… rejected custom-domain attachment …` | The zone isn't in this account or isn't active yet. Fix it in Cloudflare, then publish again. |
| Stuck on **Queued** | The worker isn't running, or it can't reach Redis (`docker compose logs worker`). |

## Analytics and inquiries

The page sends page views and inquiry-form messages to `TRACKING_API_URL`, which must be a public
HTTPS address of this dashboard's `/api/track`. The README explains how to expose it with
Cloudflare Tunnel or a reverse proxy. When traffic reaches it through Cloudflare, the visitor's
country comes from the `CF-IPCountry` header; otherwise countries show as *Unknown*.

If you change `TRACKING_API_URL`, publish your domains again so their pages use the new address.

## Removing a site

Parkfolio doesn't delete Pages projects. To take a page down, remove the custom domain and the
project in the Cloudflare dashboard (**Workers & Pages → the project → Settings → Delete project**).

## Hosting the dashboard on Cloudflare

Not supported today. The dashboard needs Node.js APIs, PostgreSQL, Redis and a Wrangler subprocess,
so run it on any container host, home server or VM. Moving it to Workers would mean a Workers-compatible
Next.js runtime, Hyperdrive or D1 for the database, Queues instead of BullMQ and the Pages API
instead of Wrangler.

## References

- [Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)
- [Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)
- [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/)
