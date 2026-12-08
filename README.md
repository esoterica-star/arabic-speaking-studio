# Arabic Speaking Studio with Tahir

Marketing site for **Tahir Abdul Hameed** — online spoken Saudi Arabic lessons,
plus a password-protected editor so Tahir can change the site's text, prices and
FAQ without touching code.

- Production: https://arabic-speaking-studio-with-tahir-xlmd4c.freebuff.site
- Stack: one Cloudflare Worker (ES module) + static assets + one D1 (SQLite) database
- No framework, no build step, no npm runtime dependencies

Everything the site needs is in this repository. It runs on a standard Cloudflare
Workers account with no Freebuff-specific code, SDK, or API.

---

## Contents

| Path | Purpose |
| --- | --- |
| `worker.js` | Whole backend: API routes, D1 access, auth, editor persistence, optional WhatsApp notify |
| `public/index.html` | Page shell; content is rendered client-side from `/api/content` |
| `public/app.js` | Content renderer, navigation, editor UI, form submission |
| `public/styles.css` | All styling |
| `public/admin/discovery.html` | Signed-in archive of past discovery submissions |
| `public/assets/` | `hero.jpg`, `logo.webp` |
| `wrangler.jsonc` | Deployment config (worker name, assets, D1 binding, compat date) |
| `schema.sql` | D1 schema, runnable with `wrangler d1 execute --file` |
| `.github/workflows/deploy.yml` | Deploys to Cloudflare on every push to `main` |
| `scripts/snapshot-content.mjs` | Copies published content into `seed/` for a new database |
| `seed/content.json`, `seed/content.sql` | Current site content, ready to load into a fresh D1 |
| `MIGRATION.md` | Step-by-step move off Freebuff: accounts, permissions, DNS, tests |
| `deploy.json` | Manifest used by Freebuff Sites only; plain `wrangler deploy` ignores it |

## Requirements

- Node.js 18+ (developed on Node 24)
- `wrangler` 4.x — installed as a dev dependency (`npm install`)
- A Cloudflare account (free tier is enough)

## Local development

```bash
npm install
cp .env.example .env      # fill in ADMIN_PASSWORD
npx wrangler dev          # http://localhost:8787
```

Notes:

- `wrangler dev` creates a **local** D1 database automatically and applies the
  schema on first request (`ensureSchema()` in `worker.js`). No migration command.
- Local data lives in `.wrangler/state` (gitignored). Delete that folder to reset.
- Editor login: `/admin`, password = `ADMIN_PASSWORD` from `.env`.
- Do not create a `.dev.vars` file *and* a `.env` file — if `.dev.vars` exists,
  Wrangler ignores `.env`.

## Environment variables

| Name | Required | Purpose |
| --- | --- | --- |
| `ADMIN_PASSWORD` | Yes, for editing | Editor/admin login. Without it the editor refuses to log in. |
| `WHATSAPP_TOKEN` | No | WhatsApp Cloud API token for lead notifications |
| `WHATSAPP_PHONE_NUMBER_ID` | No | Cloud API phone number ID |
| `WHATSAPP_TO` | No | Number that receives new-lead notifications |
| `WHATSAPP_TEMPLATE_NAME` | No | Template name, default `new_client_discovery` |
| `WHATSAPP_TEMPLATE_LANG` | No | Template language, default `en_US` |

`DB` is a **binding**, not a variable — see deploy step 2.

Secrets never enter the repository: `.gitignore` excludes `.env`, `.env.*`,
`.dev.vars`, `.wrangler/` and `node_modules/`. `.env.example` is the only
committed template and holds no values.

## Deploy to your own Cloudflare account

For the full runbook — accounts, API token permissions, DNS records at the
registrar and the pre-switch test list — see **[MIGRATION.md](MIGRATION.md)**.

### Automatic deployments from GitHub

`.github/workflows/deploy.yml` deploys on every push to `main`. Add two
repository secrets (Settings → Secrets and variables → Actions):

| Secret | Where it comes from |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | Cloudflare → My Profile → API Tokens (scopes listed in MIGRATION.md) |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare → Workers & Pages → Account ID |

### Manual deploy

```bash
npm install
npx wrangler login

# 1. Create the database, then paste the printed database_id into wrangler.jsonc
npx wrangler d1 create tahir-arabic-studio

# 2. Set the editor password
npx wrangler secret put ADMIN_PASSWORD

# 3. Ship
npx wrangler deploy
```

The first request creates the tables (`content`, `settings`, `leads`,
`discovery_submissions`) and seeds `DEFAULT_CONTENT` from `worker.js`. The
printed `*.workers.dev` URL is live immediately.

To roll back, `npx wrangler deployments list` then
`npx wrangler rollback [deployment-id]`.

### Custom domain with HTTPS

Cloudflare issues and renews the certificate automatically once the zone is on
Cloudflare (free plan is fine):

1. Add the domain as a zone in the Cloudflare dashboard and change the
   registrar's nameservers to the two Cloudflare gives you. Wait for "Active".
2. In the Worker: **Settings → Domains & Routes → Add → Custom domain**, enter
   `yourdomain.com` (and add `www` as a second custom domain, redirecting to the
   apex with a Redirect Rule if you want one canonical host).
3. Cloudflare creates the DNS record and provisions the certificate. This
   usually takes a minute or two; nothing in this repo needs to change, because
   every URL the app produces is derived from the incoming request.

## Testing

```bash
npm run check     # syntax of worker.js and public/app.js
npm run smoke     # 17 end-to-end checks against a running `npm run dev`
```

`scripts/smoke-test.sh` expects the local server on `http://127.0.0.1:8788`. It
covers page/assets, content API, clean-URL redirects, the discovery form, empty
and valid bookings, cross-origin rejection, the unsigned 401, editor login and
that the booking appears in the admin list. It writes to the **local** database
only.

## Content editing

1. Open `/admin`, sign in with `ADMIN_PASSWORD`.
2. Edit copy, prices, FAQ, images, contact details.
3. Save. Content is stored in the D1 `content` table as JSON with a version
   number; the public page polls `/api/version` and re-renders on change.

`DEFAULT_CONTENT` in `worker.js` only seeds an **empty database**. Bumping
`CONTENT_SCHEMA` forces stored content to be replaced by the defaults — do not
bump it unless you intend to reset what Tahir typed.

### Database tables

- `content` — one row (`id='site'`): the whole page as JSON + version
- `settings` — key/value: password hash and salt
- `leads` — booking form submissions (`name`, `email`, `phone`, `note`, `created_at`)
- `discovery_submissions` — discovery-form answers + status

### Backup and reset

```bash
# Full backup of stored content and leads
npx wrangler d1 export tahir-arabic-studio --remote --output backup.sql

# Password reset: delete the stored hash, then log in with ADMIN_PASSWORD
npx wrangler d1 execute tahir-arabic-studio --remote \
  --command "DELETE FROM settings WHERE key='password'"
```

`wrangler d1 export` is the backup mechanism — there is no automatic one.

## API

| Route | Method | Auth | Purpose |
| --- | --- | --- | --- |
| `/api/version` | GET | – | Current content version |
| `/api/content` | GET | – | Public content JSON |
| `/api/content` | POST | session | Save content |
| `/api/session` | GET | – | Whether the caller is signed in |
| `/api/login` / `/api/logout` | POST | – | Session cookie |
| `/api/password` | POST | session | Change editor password |
| `/api/leads` | POST | – | Booking form submission |
| `/api/leads` | GET | session | List leads |
| `/api/leads/:id` | DELETE | session | Delete a lead |
| `/api/discovery`, `/api/discovery/form` | POST / GET | – | Removed before launch — return `404` |
| `/api/discovery/admin/list` | GET | session | Submissions list |
| `/api/discovery/admin/item` | GET / DELETE | session | One submission |
| `/api/discovery/admin/status` | POST | session | Update submission status |

State-changing requests require a same-origin `Origin` header. Passwords are
stored as PBKDF2 hashes; login attempts are rate limited per IP.

## Costs

There is no paid dependency in this repository, and nothing here bills per user.

- **Cloudflare Workers free plan** — 100,000 requests/day; this is a small
  brochure site (a few thousand requests/month), so it stays free.
- **D1 free tier** — 5 GB storage, 5M rows read/day. Current use is well under.
- **Domain** — the only unavoidable recurring cost. `arabicwithtahir.com` is
  registered at Cloudflare Registrar for **US$11.17/year**, which includes
  WHOIS privacy and DNS at cost.
- **WhatsApp Cloud API** (optional) — Meta's per-conversation pricing applies
  only if you enable lead notifications. Leave the `WHATSAPP_*` variables unset
  to keep it off entirely.

No service needs to be purchased for the site to run; the Worker and D1 fit in
the free tier.

## Maintenance

- Content and prices: through `/admin`, no deploy needed.
- Copy or layout in the page chrome: edit the files and `npx wrangler deploy`.
- Asset changes: bump the `?v=` query on `/styles.css` and `/app.js` in
  `public/index.html` so browsers pick up the new files.
- Upgrades: `npm outdated`, then bump `wrangler` in `package.json`.
- Renew the domain yearly; Cloudflare renews certificates automatically.

## Before public launch

See `AUDIT.md` for the outstanding items, and `MIGRATION.md` for the move to
your own Cloudflare account step by step. Chiefly outstanding: an email address
Tahir has confirmed, social profile links, a physical address/hours if he wants
them shown, real photography, and batch dates. The public discovery
questionnaire has been removed.
