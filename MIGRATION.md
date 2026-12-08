# Migration runbook — off Freebuff, onto your own Cloudflare account

This is the exact order to follow. Nothing here costs money except the domain
you are buying from Porkbun; every Cloudflare service used is on the free plan,
and Cloudflare's free plan **does** allow commercial use.

Current state: the site runs on Freebuff Sites (a Cloudflare account you do not
control). The application code is already portable — this runbook moves the
hosting, the database and the domain to accounts in your name.

---

## 1. Accounts to create

| Account | Cost | Why |
| --- | --- | --- |
| **Cloudflare** — https://dash.cloudflare.com/sign-up | Free | Hosts the site (Workers), the database (D1), the DNS zone and the TLS certificate |
| **GitHub** — https://github.com/signup | Free | Holds the source and runs the automatic deploy on every push |
| Porkbun | Domain only | You already plan to buy the domain here |
| Meta / Facebook developer (optional) | Free | Only if you later want WhatsApp lead notifications. The site works without it |

No paid Cloudflare plan, subscription, or add-on is required.

## 2. Why Workers, not Pages

The site is a single ES-module Worker that serves an API (`/api/*`), reads and
writes D1, and serves static assets through the `ASSETS` binding. Cloudflare
**Workers with static assets** is the native fit and needs zero code changes.
Pages would mean moving the API into Pages Functions and re-mapping bindings —
more work, more risk, no benefit. Both have the same free-tier allowances, so
Pages is not being used.

---

## 3. Push the source to GitHub

The repository is initialised here with a commit ready, but there is no remote:
this machine has no GitHub CLI and no GitHub account connected, so the push must
be authorised by you.

```bash
# In this folder, after creating an empty private repo on github.com
git remote add origin https://github.com/<your-user>/<repo>.git
git branch -M main
git push -u origin main
```

Keep it **private** if you do not want the source public. `.gitignore` already
excludes `.env`, `.env.*`, `.dev.vars`, `.wrangler/` and `node_modules/`, so no
credential can be committed by accident. Before your first push, confirm:

```bash
git status --short          # should be clean
git ls-files | grep -E '\.env|\.dev\.vars' || echo "no secret files tracked"
```

## 4. Permissions: the Cloudflare API token

Create **one** token at Cloudflare dashboard → **My Profile → API Tokens →
Create Token → Create Custom Token**.

Required permissions:

| Scope | Permission | Needed for |
| --- | --- | --- |
| Account | **Workers Scripts : Edit** | deploying the worker |
| Account | **D1 : Edit** | creating the database, running schema/seed/backup |
| Account | **Account Settings : Read** | letting Wrangler resolve your account |
| Zone | **Workers Routes : Edit** | attaching `yourdomain.com` to the worker |
| Zone | **Zone : Read** | listing the zone when attaching the domain |

- **Account resources:** Include → your account.
- **Zone resources:** Include → All zones in account (simplest; you can narrow
  to the one domain once it is added).
- **Client IP address filtering:** leave empty.
- **TTL:** set an expiry you will remember, or leave it non-expiring.

Copy the token once — Cloudflare shows it a single time. This is the only
credential the pipeline needs; the admin password is a separate Worker secret.

In GitHub → your repo → **Settings → Secrets and variables → Actions → New
repository secret**, add:

| Secret name | Value |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | the token from above |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare dashboard → Workers & Pages → Account ID (right-hand column) |

Never commit these; repository secrets are encrypted and only exposed to the
workflow at run time. Rotate by editing the secret — no code change needed.

## 5. Create the database and the admin password

Run these locally once (they use Wrangler's own login or the token above):

```bash
npm install
npx wrangler login                     # or: export CLOUDFLARE_API_TOKEN=...

npx wrangler d1 create tahir-arabic-studio
# → copy the printed database_id into wrangler.jsonc, replacing the 000…0 placeholder

npx wrangler d1 execute tahir-arabic-studio --remote --file=./schema.sql

npx wrangler secret put ADMIN_PASSWORD  # choose a new, long password
```

The admin password is stored as a Worker secret, never in the repo and never in
the workflow. If WhatsApp notifications are wanted later, add `WHATSAPP_TOKEN`,
`WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TO` (and optionally the template name and
language) the same way — `wrangler secret put <NAME>`.

## 6. Deploy and confirm the pipeline

```bash
npx wrangler deploy
```

That prints a `https://tahir-arabic-studio.<subdomain>.workers.dev` URL which is
live immediately. Now test automatic deployment: make a trivial commit and push
to `main`; the **Actions** tab should show “Deploy to Cloudflare Workers”
running `bun install`, `node --check`, then `wrangler deploy`. If it fails on
auth, the token is missing a permission from the table in step 4.

## 7. Carry over Tahir's current content

The new database starts from the defaults in `worker.js`. To move the exact text
he has now (content version 6):

```bash
npm run snapshot    # reads the live site → seed/content.json + seed/content.sql
npm run db:seed     # loads it into your new D1
```

`seed/content.sql` is committed, so this works even without the old site. Images
alt tag text, prices and FAQ all come across because they live in the content
document, not the code. Existing enquiries do **not** come across — export them
from Freebuff's database before it is switched off if they matter.

## 8. Custom domain at Porkbun → Cloudflare, free HTTPS

A Workers custom domain requires the domain to be a zone in the **same**
Cloudflare account as the worker, so the nameservers must move to Cloudflare.
Do not create A/CNAME records by hand for the site — Cloudflare manages those.

1. **Cloudflare → Add a site**, enter `yourdomain.com`, choose the **Free** plan.
2. Cloudflare shows two nameservers, e.g. `ada.ns.cloudflare.com` and
   `bob.ns.cloudflare.com`.
3. **Porkbun → your domain → Authoritative Nameservers**, replace Porkbun's
   nameservers with exactly those two. If DNSSEC is enabled at Porkbun, remove
   the DS record first or the switch will stall.
4. Wait for Cloudflare to report the zone **Active** — usually minutes, up to
   24 hours. Porkbun's DNS records are not needed; Cloudflare takes over.
5. **Workers & Pages → your worker → Settings → Domains & Routes → Add →
   Custom domain**, enter `yourdomain.com`. Cloudflare creates the proxied DNS
   record and issues the TLS certificate automatically (typically under two
   minutes; no certificate to buy or renew).
6. Add `www.yourdomain.com` as a second custom domain if you want it served.
   To make it canonical, add a **Redirect Rule** (`www` → apex) or the reverse.

Then no further DNS work is needed. Later additions, if you want them:
email (MX/SPF at your mail provider), or `_dmarc` — none are required for the
website to work.

### DNS records summary

| Record | Type | Value | Who creates it |
| --- | --- | --- | --- |
| nameservers at Porkbun | NS | the two `*.ns.cloudflare.com` names Cloudflare gives you | you, at Porkbun |
| `yourdomain.com` | A/AAAA (proxied) | managed by Cloudflare | automatic on adding the custom domain |
| `www` | A/AAAA or CNAME (proxied) | managed by Cloudflare | automatic, if you add the `www` custom domain |

Nothing else is needed for hosting or HTTPS.

## 9. Test before switching

Run the full local suite (already executed in this project, see below) and then
repeat against the new deployment:

```bash
npm run check                                  # syntax
npx wrangler deploy --dry-run                  # portability
curl -s https://<new-host>/api/content | head  # content present
```

- [ ] Home page renders with content, logo, hero image
- [ ] All three WhatsApp buttons open `wa.me/966599814787` with the greeting
- [ ] No `tel:` link exists (no dialler prompt)
- [ ] Booking form rejects an empty submit and accepts a real one
- [ ] Enquiry appears at `/admin` after signing in with the new password
- [ ] A POST from another origin is refused (`403`)
- [ ] `/api/leads` without a session is refused (`401`)
- [ ] Mobile at 390 px: no horizontal scroll, form visible, menu opens
- [ ] Anchor links land below the sticky header
- [ ] HTTPS padlock on the custom domain, and `http://` redirects to `https://`

Documented test results from this project:

- Local Wrangler runtime: schema auto-created, booking POST `200`, row readable,
  empty submit `400`, foreign origin `403`, unsigned `/api/leads` `401`.
- Production (Freebuff): same behaviour, plus 390 px layout and menu checks.

## 10. Cutover and rollback

1. Verify the new `workers.dev` URL fully — it is public but unindexed.
2. Attach the domain (step 8); the old Freebuff URL keeps working in parallel.
3. Update any WhatsApp/Instagram/business links that point at the old URL.
4. Once the domain has served correctly for a few days, unpublish the Freebuff
   site. Do not delete its database until you have exported leads and content.

Rollback at any point: the Freebuff deployment is untouched until you unpublish
it, and DNS can be pointed back at Porkbun's nameservers.

## Costs to expect

| Item | Amount |
| --- | --- |
| Porkbun `.com` registration | ~US$9–12/year (plus ICANN fee), renews yearly |
| Cloudflare Workers + D1 (free plan) | US$0 — commercial use allowed; 100k requests/day and 5 GB D1 |
| TLS certificate | US$0, automatic |
| GitHub Actions (private repo) | US$0 on the free monthly minutes allowance |
| WhatsApp Cloud API | US$0 while disabled; per-conversation pricing only if enabled |

Nothing in this plan requires a paid subscription. No purchase has been made.
