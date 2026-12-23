#!/usr/bin/env bash
# End-to-end check against a running app (next start) with PostgreSQL and Redis.
# Usage: BASE_URL=http://127.0.0.1:3000 DASHBOARD_USER=... DASHBOARD_PASSWORD=... DATABASE_URL=... tests/smoke.sh
# Needs curl, python3 and psql. Creates a test domain named smoke-<random>.com.
set -euo pipefail
BASE_URL="${BASE_URL:-http://127.0.0.1:3000}"
AUTH="$DASHBOARD_USER:$DASHBOARD_PASSWORD"
NAME="smoke-$RANDOM$RANDOM.com"
fail() { echo "FAIL: $*" >&2; exit 1; }
expect() { [ "$2" = "$3" ] || fail "$1: expected $3, got $2"; echo "ok  $1"; }
code() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
psql_url="${DATABASE_URL%%\?*}"

body=$(python3 - "$NAME" <<'PY'
import json, sys
name = sys.argv[1]
sections = [
    {"id": "hero", "kind": "hero", "enabled": True, "eyebrow": "For sale", "title": name, "body": "A short name.", "buttonLabel": "Make an offer"},
    {"id": "contact", "kind": "contact", "enabled": True, "eyebrow": "", "title": "Make an offer", "body": "", "buttonLabel": "Send"},
]
content = {"seoTitle": "", "seoDescription": "Test", "socialTitle": "", "socialDescription": "", "customSchema": "",
           "sections": sections, "footer": {"notice": "", "copyright": "", "showAskingPrice": True, "links": []}}
print(json.dumps({"name": name, "theme": "luxe", "price": 1000, "niche": "", "contactEmail": "", "keywords": [], "content": content}))
PY
)

expect "dashboard needs sign-in" "$(code "$BASE_URL/")" 401
expect "dashboard with sign-in" "$(code -u "$AUTH" "$BASE_URL/")" 200
expect "cross-site write refused" "$(code -u "$AUTH" -X POST -H 'Origin: https://evil.example' -H 'Sec-Fetch-Site: cross-site' -H 'Content-Type: text/plain' --data "$body" "$BASE_URL/api/domains")" 403
expect "non-JSON write refused" "$(code -u "$AUTH" -X POST -H 'Content-Type: text/plain' --data "$body" "$BASE_URL/api/domains")" 403

created=$(curl -s -u "$AUTH" -X POST -H 'Content-Type: application/json' -H 'Sec-Fetch-Site: same-origin' --data "$body" "$BASE_URL/api/domains")
id=$(printf '%s' "$created" | python3 -c 'import json,sys; print(json.load(sys.stdin)["domain"]["id"])') || fail "create domain: $created"
echo "ok  domain created"

# Pretend the site was published (publishing itself needs a Cloudflare account).
key=$(psql "$psql_url" -At -c "UPDATE \"Domain\" SET status='LIVE', \"publishedAt\"=now() WHERE id='$id' RETURNING \"siteKey\";" | head -1)
track() {
  code -X POST -H "Origin: https://$NAME" -H 'Content-Type: text/plain;charset=UTF-8' \
    --data "{\"siteKey\":\"$key\",\"event\":\"$1\",\"visitorId\":\"6f1c2a9e-1d2b-4c3d-8e4f-5a6b7c8d9e0f\",\"path\":\"/\"${2:-}}" "$BASE_URL/api/track"
}
expect "page view from the published site" "$(track pageview)" 200
expect "page view from another origin refused" "$(code -X POST -H 'Origin: https://evil.example' -H 'Content-Type: text/plain' --data "{\"siteKey\":\"$key\",\"event\":\"pageview\",\"visitorId\":\"6f1c2a9e-1d2b-4c3d-8e4f-5a6b7c8d9e0f\",\"path\":\"/\"}" "$BASE_URL/api/track")" 403
expect "oversized event refused" "$(code -X POST -H "Origin: https://$NAME" -H 'Content-Type: text/plain' --data "$(head -c 20000 /dev/zero | tr '\0' 'a')" "$BASE_URL/api/track")" 413

update=$(printf '%s' "$body" | python3 -c 'import json,sys; d=json.load(sys.stdin); d.pop("name"); d["price"]=2000; print(json.dumps(d))')
expect "edit the domain" "$(code -u "$AUTH" -X PUT -H 'Content-Type: application/json' -H 'Sec-Fetch-Site: same-origin' --data "$update" "$BASE_URL/api/domains/$id")" 200
expect "page view after an edit (site still live)" "$(track pageview)" 200
expect "buyer inquiry after an edit" "$(track inquiry ',"email":"buyer@example.com","message":"Is it available?"')" 200

curl -s -u "$AUTH" "$BASE_URL/api/inquiries" | grep -q '"buyer@example.com"' || fail "inquiry not in the inbox"
echo "ok  inquiry in the inbox"
echo "all smoke checks passed"
