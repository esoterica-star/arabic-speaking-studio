# Migration runbook — Freebuff → your own Cloudflare account

Domain: **arabicwithtahir.com**, bought through **Cloudflare Registrar**
(US$11.17/year, the only recurring cost).

Because the registrar *is* Cloudflare, the domain's zone already lives in your
account. There are **no nameservers to change, no DNS records to add by hand,
and no Porkbun step**. Attaching the site is one click, and the certificate is
issued automatically.

Everything in this document is free tier. Nothing is purchased by these steps.

---

## What is already done (no action from you)

- Source is a git repository with two commits, and the app is confirmed portable:
  `wrangler deploy --dry-run` bundles it with only `DB` (D1) and `ASSETS` bindings.
- `.github/workflows/deploy.yml` deploys on every push to `main`.
- `schema.sql` creates the four tables; the worker also creates them on first
  request, so an empty database is safe.
- `seed/content.sql` holds the current published content (version 6) — Tahir's
  prices, FAQs, contact details — ready to load into a fresh database.
- `scripts/export-freebuff.mjs` pulls content **and student enquiries** from the
  old deployment (enquiries need the old admin password — see step 6).
- `scripts/smoke-test.sh` — 17 automated checks against the real Worker runtime.
- The public discovery questionnaire is deleted (`public/discovery.html`), and
  `/api/discovery/form` and `POST /api/discovery` now return `404`. The signed-in
  archive at `/admin/discovery` remains so past submissions stay readable.
- `.gitignore` excludes `.env`, `.env.*`, `.dev.vars`, `.wrangler/`,
  `seed/leads.json`, `seed/leads.sql` and `backup.sql`.

## Accounts

| Account | Status | Cost |
| --- | --- | --- |
| Cloudflare (site + domain registrar) | created | domain only |
| GitHub | needed | free |
| Meta / Facebook developer | only if WhatsApp notifications are ever wanted | free |

## Why Workers rather than Pages

The site is one ES-module Worker with an API, D1 access and a static bundle
behind the `ASSETS` binding. Workers + static assets is the native target and
needs zero code changes. Pages would require rewriting the API as Pages
Functions. Both have the same free allowances, so Pages is not used.

---

# Steps

Each step ends with something you can see working. Do them in order; the
database must exist before the first automatic deployment runs.

## Step 1 — GitHub repository and first push

1. github.com → **New repository** → name it (e.g. `arabic-speaking-studio`) →
   **Private** → do **not** add a README, .gitignore or licence → **Create**.
2. Copy the HTTPS URL, e.g. `https://github.com/<you>/arabic-speaking-studio.git`.
3. In this folder, run:

```bash
git remote add origin https://github.com/<you>/<repo>.git
git branch -M main
git push -u origin main
```

A browser window will ask you to sign in to GitHub — that is Git Credential
Manager, not a password typed into chat. The first push uploads 2 commits.

**Checkpoint:** the repository page shows `worker.js`, `public/`, `MIGRATION.md`.

## Step 2 — Two repository secrets

1. Cloudflare dashboard → **My Profile → API Tokens → Create Token →
   Create Custom Token**. Permissions:

   | Scope | Permission |
   | --- | --- |
   | Account | Workers Scripts : Edit |
   | Account | D1 : Edit |
   | Account | Account Settings : Read |
   | Zone | Workers Routes : Edit |
   | Zone | Zone : Read |

   Account resources: your account. Zone resources: All zones (or just
   `arabicwithtahir.com`). No IP filtering. Create, then copy the token — it is
   shown once.
2. Cloudflare → **Workers & Pages** → copy the **Account ID** from the right-hand
   panel.
3. GitHub → repo → **Settings → Secrets and variables → Actions → New repository
   secret**: add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

**Checkpoint:** both secrets are listed (values are never shown again).

## Step 3 — One command: database, tables, deploy, password, content

```bash
npm install
npm run setup
```

`scripts/setup-cloudflare.mjs` does, in order:

1. opens the browser once so you can authorise Cloudflare (skip if already signed in)
2. creates the D1 database `tahir-arabic-studio` if it does not exist
3. writes its real id into `wrangler.jsonc`
4. creates the tables from `schema.sql`
5. deploys the Worker
6. stores `ADMIN_PASSWORD` as an encrypted Worker secret (you type it at the prompt)
7. loads the content snapshot from `seed/content.sql`

It prints no secrets and enables nothing paid. If you prefer doing it by hand the
underlying commands are `wrangler login`, `wrangler d1 create`, `wrangler d1
 execute … --remote --file=./schema.sql`, `wrangler deploy`, `wrangler secret put
ADMIN_PASSWORD`, `wrangler d1 execute … --remote --file=./seed/content.sql`.

The password is stored as a Worker secret — never in git, never in the workflow,
never in chat. Use a new one for the new host; the old one stays with the old
deployment until you retire it.

**Checkpoint:** `npx wrangler d1 list` shows the database; `npx wrangler secret
list` shows `ADMIN_PASSWORD`; `npm run setup` ends by printing the workers.dev
address.

## Step 4 — Verify the automatic pipeline

Push a trivial change (or use **Actions → Deploy to Cloudflare Workers → Run
workflow**). The run installs with bun, syntax-checks, then deploys.

**Checkpoint:** a green run in the Actions tab.

## Step 6 — Bring across content and enquiries

Content (public, no password needed):

```bash
npm run snapshot     # writes seed/content.json + seed/content.sql from the live site
npm run db:seed      # loads it into your new D1
```

Enquiries (personal data — run this yourself; the script reads the password from
the environment and never prints it). Use the password that works on the **old**
Freebuff site:

```bash
ADMIN_PASSWORD='the current editor password' node scripts/export-freebuff.mjs
npx wrangler d1 execute tahir-arabic-studio --remote --file=./seed/leads.sql
```

**Checkpoint:** `/admin` on the new host lists the same students as the old site.

## Step 7 — Attach arabicwithtahir.com

The zone already exists in your Cloudflare account, so:

1. Cloudflare → **Workers & Pages → tahir-arabic-studio → Settings → Domains &
   Routes → Add → Custom domain**.
2. Enter `arabicwithtahir.com` → **Add domain**.
3. Cloudflare creates the proxied DNS record and the TLS certificate. Usually
   under two minutes; the row turns **Active**.

Optional: add `www.arabicwithtahir.com` as a second custom domain, and a
**Redirect Rule** (`www` → apex) if you want one canonical address.

No A/AAAA/CNAME records need to be created or edited, and there is no
nameserver change. DNSSEC, if you enable it later, is handled inside Cloudflare.

**Checkpoint:** `https://arabicwithtahir.com` loads with a padlock, and
`http://` redirects to `https://`.

## Step 8 — Test before switching

```bash
npm run dev          # terminal 1
npm run smoke        # terminal 2 — 16 checks
```

Then repeat on the new production URL, `/admin` included:

- [ ] Home page renders with content, logo, hero image
- [ ] Three WhatsApp buttons open `wa.me/966599814787` with the greeting
- [ ] No `tel:` link anywhere (no dialler prompt)
- [ ] Booking form rejects an empty submit, accepts a real one
- [ ] The booking appears in `/admin` after signing in
- [ ] Foreign-origin POST is refused (`403`); `/api/leads` without a session is `401`
- [ ] `/discovery.html` and `/api/discovery/form` both return `404`
- [ ] Mobile at 390 px: no horizontal scroll, form visible, menu opens
- [ ] Anchor links land below the sticky header
- [ ] Padlock on `https://arabicwithtahir.com`

## Step 9 — Cutover (only after you approve)

1. Confirm the new domain has been healthy for a few days.
2. Update WhatsApp, Instagram or business links that point at the old URL.
3. Unpublish the Freebuff site (its code and data stay until you delete it).
4. Keep the Freebuff database until you are satisfied the leads export is complete.

Rollback: the Freebuff deployment keeps serving until you unpublish it, so the
old URL remains a working fallback the whole time.

## Costs

| Item | Amount |
| --- | --- |
| `arabicwithtahir.com` at Cloudflare Registrar | US$11.17/year, renews yearly |
| Cloudflare Workers + D1 (free plan) | US$0, commercial use allowed |
| TLS certificate | US$0, automatic |
| GitHub private repo + Actions | US$0 within the free minutes allowance |
| WhatsApp Cloud API | US$0 while disabled |
