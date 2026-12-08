#!/usr/bin/env bash
# Smoke test for the Cloudflare-native runtime (wrangler dev + local D1).
set -u
BASE=http://127.0.0.1:8788
cd "$(dirname "$0")/.." 2>/dev/null || true
pass=0; fail=0
check() { local name="$1" expect="$2" got="$3"; if [ "$got" = "$expect" ]; then echo "PASS  $name ($got)"; pass=$((pass+1)); else echo "FAIL  $name — expected $expect, got $got"; fail=$((fail+1)); fi; }

code=$(curl -s -o /tmp/t_content -w '%{http_code}' "$BASE/api/content")
check "GET /api/content" 200 "$code"
grep -q '"schema":3' /tmp/t_content && { echo "PASS  content schema is 3"; pass=$((pass+1)); } || { echo "FAIL  content schema"; fail=$((fail+1)); }

code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/")
check "GET / (home)" 200 "$code"
code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/styles.css")
check "GET /styles.css" 200 "$code"
code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/app.js")
check "GET /app.js" 200 "$code"
code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/assets/hero.jpg")
check "GET /assets/hero.jpg" 200 "$code"
# The public questionnaire was removed before launch and must stay gone.
# Unknown paths fall back to the home page, so check the content, not just the code.
code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/discovery.html")
check "public questionnaire redirects away" 307 "$code"
curl -sL -o /tmp/t_disc "$BASE/discovery.html"
if grep -q 'Information Form' /tmp/t_disc; then
  echo "FAIL  questionnaire content is still served"; fail=$((fail+1))
else
  echo "PASS  questionnaire content is gone"; pass=$((pass+1))
fi
code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/api/discovery/form")
check "discovery form API is gone" 404 "$code"
code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/api/discovery" \
  -H 'content-type: application/json' -H "origin: $BASE" -d '{"form":"arabic-academy","answers":{}}')
check "discovery submit API is gone" 404 "$code"

code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/api/leads" \
  -H 'content-type: application/json' -H "origin: $BASE" \
  -d '{"name":"","email":"bad","phone":""}')
check "empty booking rejected" 400 "$code"

code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/api/leads" \
  -H 'content-type: application/json' -H 'origin: https://evil.example' \
  -d '{"name":"X Y","email":"a@b.co","phone":"+966500000000"}')
check "foreign origin rejected" 403 "$code"

code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/api/leads")
check "leads list without session" 401 "$code"

code=$(curl -s -o /tmp/t_lead -w '%{http_code}' -X POST "$BASE/api/leads" \
  -H 'content-type: application/json' -H "origin: $BASE" \
  -d '{"name":"Smoke Test","email":"smoke@example.com","phone":"+966500000001"}')
check "valid booking accepted" 200 "$code"

PW=$(grep '^ADMIN_PASSWORD=' .dev.vars | cut -d= -f2-)
code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/api/login" \
  -H 'content-type: application/json' -H "origin: $BASE" \
  -c /tmp/t_jar -d "{\"password\":\"$PW\"}")
check "editor login" 200 "$code"

code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/api/login" \
  -H 'content-type: application/json' -H "origin: $BASE" \
  -d '{"password":"definitely-wrong"}')
echo "INFO  wrong password returns HTTP $code"
[ "$code" = "200" ] && { echo "FAIL  wrong password was accepted"; fail=$((fail+1)); }

code=$(curl -s -o /tmp/t_admin -w '%{http_code}' -b /tmp/t_jar "$BASE/api/leads")
check "leads list with session" 200 "$code"
grep -q 'Smoke Test' /tmp/t_admin && { echo "PASS  booking visible in admin"; pass=$((pass+1)); } || { echo "FAIL  booking missing from admin"; fail=$((fail+1)); }

echo "-----"
echo "pass=$pass fail=$fail"
[ "$fail" -eq 0 ]
