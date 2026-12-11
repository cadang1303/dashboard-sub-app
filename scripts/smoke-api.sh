#!/usr/bin/env bash
# API-flow smoke test against the production build (run `npm run build` first).
# Uses a throwaway postgres:17 Docker container and a random session secret; needs Docker.
# Usage: bash scripts/smoke-api.sh [port]
set -u
cd "$(dirname "$0")/.."
PORT=${1:-3998}
B=http://localhost:$PORT
TMP=$(mktemp -d)  # server log and response bodies
PGPASS=$(openssl rand -hex 16)
PG=$(docker run -d --rm -e POSTGRES_PASSWORD="$PGPASS" -p 127.0.0.1::5432 postgres:17) || { echo "docker run failed"; exit 1; }
PGPORT=$(docker port "$PG" 5432/tcp | head -1 | sed 's/.*://')
export DATABASE_URL=postgres://postgres:$PGPASS@127.0.0.1:$PGPORT/postgres NUXT_APP_SECRET=$(openssl rand -base64 32) PORT APP_URL=$B
unset RESEND_API_KEY MAIL_FROM  # never send real mail from smoke
FAILS=0
PID=

start() {
  node .output/server/index.mjs >"$TMP/server.log" 2>&1 & PID=$!
  for _ in $(seq 1 40); do curl -s -o /dev/null "$B/login" && return 0; sleep 0.5; done
  echo "server did not start"; cat "$TMP/server.log"; exit 1
}
stop() { [ -n "$PID" ] && kill "$PID" 2>/dev/null; wait "$PID" 2>/dev/null; PID=; }
trap 'stop; docker rm -f "$PG" >/dev/null 2>&1; rm -rf "$TMP"' EXIT

# check <label> <expected status> <curl args...>; body is left in $TMP/body
check() {
  local label=$1 want=$2; shift 2
  local got; got=$(curl -s -o "$TMP/body" -w '%{http_code}' -H 'content-type: application/json' "$@")
  if [ "$got" = "$want" ]; then printf 'ok   %-34s %s\n' "$label" "$got"
  else printf 'FAIL %-34s want %s got %s: %s\n' "$label" "$want" "$got" "$(head -c 200 "$TMP/body")"; FAILS=$((FAILS + 1)); fi
}
id() { sed -n 's/^{"data":{"id":"\([^"]*\)".*/\1/p' "$TMP/body"; }
# curl skips Secure cookies over plain http, so pass the session cookie explicitly.
login() {
  curl -s -o /dev/null -H 'content-type: application/json' -d "{\"email\":\"$1\",\"password\":\"Abcdefg1\"}" "$B/api/auth/register"
  session "$1"
}
session() {
  echo "Cookie: nuxt-auth-session=$(curl -s -D - -o /dev/null -H 'content-type: application/json' \
    -d "{\"email\":\"$1\",\"password\":\"Abcdefg1\"}" "$B/api/auth/login" | sed -n 's/^[Ss]et-[Cc]ookie: nuxt-auth-session=\([^;]*\);.*/\1/p')"
}

for _ in $(seq 1 60); do docker exec "$PG" pg_isready -q -h 127.0.0.1 -U postgres && break; sleep 0.5; done
npm run db:migrate >"$TMP/migrate.log" 2>&1 || { echo "migrate failed"; cat "$TMP/migrate.log"; exit 1; }
start

check 'register' 201 -d '{"email":"smoke-a@example.test","password":"Abcdefg1"}' "$B/api/auth/register"
check 'register duplicate (case) looks the same' 201 -d '{"email":"SMOKE-A@example.test","password":"Abcdefg1"}' "$B/api/auth/register"
check 'login wrong password' 401 -d '{"email":"smoke-a@example.test","password":"Wrong1234"}' "$B/api/auth/login"
A=$(login smoke-a@example.test)
O=$(login smoke-b@example.test)
check 'me' 200 -H "$A" "$B/api/auth/me"
check 'unauthenticated list' 401 "$B/api/subscriptions"

check 'subscription create' 201 -H "$A" -d '{"name":"Smoke sub","amount":"100000","currency":"VND","billingCycle":"MONTHLY","nextBillingDate":"2026-01-05T00:00:00"}' "$B/api/subscriptions"
S=$(id)
check 'subscription renew' 200 -H "$A" -d '{}' "$B/api/subscriptions/$S/renew"
check 'subscription other owner 404' 404 -H "$O" "$B/api/subscriptions/$S"
check 'subscription other owner patch 404' 404 -H "$O" -X PATCH -d '{"name":"x"}' "$B/api/subscriptions/$S"
check 'subscription delete' 200 -H "$A" -X DELETE "$B/api/subscriptions/$S"
check 'subscription restore' 200 -H "$A" -X POST "$B/api/subscriptions/$S/restore"
check 'subscription history' 200 -H "$A" "$B/api/subscriptions/$S/history"

# Two restores at once on real Postgres: the row lock must let exactly one through (PGlite unit tests cannot race).
check 'race: delete' 200 -H "$A" -X DELETE "$B/api/subscriptions/$S"
RACERS=
for n in 1 2; do curl -s -o /dev/null -w '%{http_code}\n' -H "$A" -X POST "$B/api/subscriptions/$S/restore" > "$TMP/race$n" & RACERS="$RACERS $!"; done
wait $RACERS  # not a bare wait: the server is a background job too
RACE=$(sort "$TMP/race1" "$TMP/race2" | tr '\n' ' ')
curl -s -o "$TMP/body" -H "$A" "$B/api/subscriptions/$S/history"
RESTORES=$(grep -o '"action":"RESTORE"' "$TMP/body" | wc -l)
[ "$RACE" = "200 409 " ] && [ "$RESTORES" -eq 2 ] && echo 'ok   race: one of two restores wins' \
  || { echo "FAIL race: restores got $RACE with $RESTORES RESTORE events (want 200 409, 2)"; FAILS=$((FAILS + 1)); }

check 'warranty create' 201 -H "$A" -d '{"name":"Smoke laptop","category":"Điện tử","purchaseDate":"2024-01-01T00:00:00","warrantyEndsAt":"2025-01-01T00:00:00"}' "$B/api/warranties"
W=$(id)
grep -q '"state":"EXPIRED"' "$TMP/body" && echo 'ok   warranty state EXPIRED' || { echo 'FAIL warranty state'; FAILS=$((FAILS + 1)); }
check 'warranty delete' 200 -H "$A" -X DELETE "$B/api/warranties/$W"
check 'warranty restore' 200 -H "$A" -X POST "$B/api/warranties/$W/restore"
check 'warranty owner sees it' 200 -H "$A" "$B/api/warranties/$W"
check 'warranty other owner 404' 404 -H "$O" -X DELETE "$B/api/warranties/$W"

check 'expense create' 201 -H "$A" -d '{"name":"Smoke expense","amount":"5000","currency":"VND","spentAt":"2025-01-01T00:00:00"}' "$B/api/expenses"
E=$(id)
check 'expense patch' 200 -H "$A" -X PATCH -d '{"name":"Smoke expense 2"}' "$B/api/expenses/$E"
check 'expense owner sees it' 200 -H "$A" "$B/api/expenses/$E"
check 'expense other owner 404' 404 -H "$O" "$B/api/expenses/$E"
check 'expense delete' 200 -H "$A" -X DELETE "$B/api/expenses/$E"
check 'expense restore' 200 -H "$A" -X POST "$B/api/expenses/$E/restore"
check 'list limit 101 rejected' 400 -H "$A" "$B/api/expenses?limit=101"

check 'account patch' 200 -H "$A" -X PATCH -d '{"monthlyCap":"500000"}' "$B/api/account"
check 'budget summary' 200 -H "$A" "$B/api/budget"
check 'budget preview invalid' 400 -H "$A" -d '{"kind":"expense","amount":"-1","currency":"VND"}' "$B/api/budget/preview"
check 'dashboard summary' 200 -H "$A" "$B/api/dashboard/summary"
check 'upcoming' 200 -H "$A" "$B/api/upcoming"
check 'notifications' 200 -H "$A" "$B/api/notifications"
check 'other owner sees nothing' 200 -H "$O" "$B/api/subscriptions"
grep -q '"totalItems":0' "$TMP/body" && echo 'ok   other owner list empty' || { echo 'FAIL other owner list'; FAILS=$((FAILS + 1)); }

# Persistence: restart the server on the same database; the sealed session must survive too.
stop; start
check 'persisted after restart' 200 -H "$A" "$B/api/subscriptions/$S"

# A production build without APP_URL must refuse email routes up front (500) and create no account.
stop; APP_URL= start
check 'register without APP_URL' 500 -d '{"email":"smoke-nourl@example.test","password":"Abcdefg1"}' "$B/api/auth/register"
grep -q 'APP_URL_MISSING' "$TMP/body" && echo 'ok   code APP_URL_MISSING' || { echo 'FAIL code APP_URL_MISSING'; FAILS=$((FAILS + 1)); }
check 'no account created without APP_URL' 401 -d '{"email":"smoke-nourl@example.test","password":"Abcdefg1"}' "$B/api/auth/login"
stop; start
check 'logout' 204 -H "$A" -X POST "$B/api/auth/logout"

# Changing the password revokes every session of that account, including the caller's.
C1=$(login smoke-c@example.test)
C2=$(session smoke-c@example.test)
check 'change password' 204 -H "$C1" -d '{"currentPassword":"Abcdefg1","newPassword":"Newpass12"}' "$B/api/auth/change-password"
check 'caller session revoked' 401 -H "$C1" "$B/api/auth/me"
check 'other session revoked' 401 -H "$C2" "$B/api/auth/me"

# Security headers on a page and on an API error response.
for u in /login /api/auth/me; do
  h=$(curl -s -D - -o /dev/null "$B$u")
  for want in '^x-frame-options: DENY' '^referrer-policy: no-referrer' '^x-content-type-options: nosniff' "^content-security-policy: .*frame-ancestors 'none'" '^strict-transport-security: max-age=31536000'; do
    printf '%s' "$h" | tr -d '\r' | grep -qi "$want" && echo "ok   header $u ${want#^}" || { echo "FAIL header $u ${want#^}"; FAILS=$((FAILS + 1)); }
  done
done
# object-src only on pages: Nitro's JSON error responses carry their own stricter CSP (script-src 'none').
curl -s -D - -o /dev/null "$B/login" | grep -qi "^content-security-policy: .*object-src 'none'" && echo "ok   header /login object-src 'none'" || { echo 'FAIL header /login object-src'; FAILS=$((FAILS + 1)); }
# Session lifetime (runtimeConfig.session.maxAge = 30 days) reaches the cookie.
curl -s -D - -o /dev/null -H 'content-type: application/json' -d '{"email":"smoke-a@example.test","password":"Abcdefg1"}' "$B/api/auth/login" \
  | grep -i '^set-cookie: nuxt-auth-session=' | grep -qi 'Max-Age=2592000' && echo 'ok   session Max-Age 30 days' || { echo 'FAIL session Max-Age'; FAILS=$((FAILS + 1)); }

echo "failures: $FAILS"
exit $((FAILS > 0))
