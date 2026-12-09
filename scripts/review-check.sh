#!/usr/bin/env bash
# Temporary end-to-end check for the student review section.
BASE="${1:-http://127.0.0.1:8788}"
pass=0; fail=0

check() {
  if [ "$2" = "$3" ]; then echo "PASS  $1 ($3)"; pass=$((pass + 1));
  else echo "FAIL  $1 — expected $2, got $3"; fail=$((fail + 1)); fi
}

for i in $(seq 1 40); do
  [ "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/")" = "200" ] && break
  sleep 1
done

# page markup
curl -s "$BASE/" -o /tmp/rv_page.html
check "page has the reviews section" 1 "$(grep -c 'id="reviews"' /tmp/rv_page.html)"
check "page has the review form" 1 "$(grep -c 'id="reviewForm"' /tmp/rv_page.html)"
check "nav links to the reviews section" 1 "$(grep -c 'href="#reviews"' /tmp/rv_page.html)"

# list before anything
code=$(curl -s -o /tmp/rv0.json -w '%{http_code}' "$BASE/api/reviews")
check "GET /api/reviews" 200 "$code"

# a real review
code=$(curl -s -o /tmp/rv1.json -w '%{http_code}' -X POST "$BASE/api/reviews" \
  -H 'content-type: application/json' -H "origin: $BASE" \
  -d '{"name":"Amina","country":"Pakistan","rating":5,"text":"Tahir explains everything clearly and my speaking improved in one month."}')
check "POST a valid review" 200 "$code"

# bad input
code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/api/reviews" \
  -H 'content-type: application/json' -H "origin: $BASE" \
  -d '{"name":"A","rating":5,"text":"too short"}')
check "short review rejected" 400 "$code"

code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/api/reviews" \
  -H 'content-type: application/json' -H "origin: $BASE" \
  -d '{"name":"Test","rating":9,"text":"rating outside the allowed range"}')
check "bad rating rejected" 400 "$code"

code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/api/reviews" \
  -H 'content-type: application/json' -H "origin: https://evil.example" \
  -d '{"name":"Spam","rating":5,"text":"from another website entirely"}')
check "foreign origin rejected" 403 "$code"

code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/api/reviews" \
  -H 'content-type: application/json' -H "origin: $BASE" \
  -d '{"name":"Bot","rating":5,"text":"filled the hidden field","website":"http://spam"}')
check "honeypot rejected" 400 "$code"

# it shows on the page data
curl -s "$BASE/api/reviews" -o /tmp/rv2.json
check "review is public" 1 "$(grep -c 'Amina' /tmp/rv2.json)"

# admin only
check "admin list needs a session" 401 "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/api/reviews/admin/list")"

PW=$(grep '^ADMIN_PASSWORD=' .dev.vars | cut -d= -f2-)
curl -s -c /tmp/rv_cookie -o /dev/null -X POST "$BASE/api/login" \
  -H 'content-type: application/json' -H "origin: $BASE" -d "{\"password\":\"$PW\"}"
check "admin list with session" 200 "$(curl -s -b /tmp/rv_cookie -o /tmp/rv3.json -w '%{http_code}' "$BASE/api/reviews/admin/list")"

ID=$(grep -o '"id":[0-9]*' /tmp/rv3.json | head -1 | cut -d: -f2)
[ -n "$ID" ] && echo "PASS  review id read ($ID)" && pass=$((pass + 1)) || { echo "FAIL  no review id"; fail=$((fail + 1)); }

# hide then show then delete
curl -s -b /tmp/rv_cookie -o /dev/null -X POST "$BASE/api/reviews/admin/hide" \
  -H 'content-type: application/json' -H "origin: $BASE" -d "{\"id\":$ID,\"hidden\":true}"
check "hidden review leaves the page" 0 "$(curl -s "$BASE/api/reviews" | grep -c 'Amina')"

curl -s -b /tmp/rv_cookie -o /dev/null -X POST "$BASE/api/reviews/admin/hide" \
  -H 'content-type: application/json' -H "origin: $BASE" -d "{\"id\":$ID,\"hidden\":false}"
check "shown review returns" 1 "$(curl -s "$BASE/api/reviews" | grep -c 'Amina')"

check "delete needs a session" 401 "$(curl -s -o /dev/null -w '%{http_code}' -X DELETE "$BASE/api/reviews/$ID" -H "origin: $BASE")"
curl -s -b /tmp/rv_cookie -o /dev/null -X DELETE "$BASE/api/reviews/$ID" -H "origin: $BASE"
check "deleted review is gone" 0 "$(curl -s "$BASE/api/reviews" | grep -c 'Amina')"

echo "-----"
echo "pass=$pass fail=$fail"
[ "$fail" -eq 0 ]
