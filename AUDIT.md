# Launch & portability audit

Audited: 2026-12-08. Scope: the deployed production site
`https://arabic-speaking-studio-with-tahir-xlmd4c.freebuff.site`, commit-ready
source in this folder, and the platform it runs on.

## What is in place

| Item | Status | Evidence |
| --- | --- | --- |
| Runs on a standard Cloudflare Worker | Done | `npx wrangler deploy --dry-run` bundles clean: 40 KiB worker, 9 static assets, bindings `env.DB` (D1) + `env.ASSETS` |
| Builds without Freebuff | Done | No Freebuff SDK, API, secret or import anywhere in `worker.js` or `public/` |
| Database | Cloudflare D1 (SQLite), tables auto-created on first request | `content`, `settings`, `leads`, `discovery_submissions` |
| File storage | Cloudflare static assets only | No R2/object storage used; images live in `public/assets/` |
| Third-party APIs | Optional WhatsApp Cloud API (`graph.facebook.com`) | Skips cleanly when `WHATSAPP_*` unset |
| External CDN | Google Fonts (`fonts.googleapis.com`) | Cosmetic only; page renders without it |
| Secrets out of git | `.dev.vars`, `.env`, `.env.*`, `.wrangler/`, `node_modules/` ignored | `git diff --cached` shows no secret files |
| Env vars documented | `.env.example` + README table | 1 required (`ADMIN_PASSWORD`), 5 optional (`WHATSAPP_*`) |
| Install/deploy/maintenance docs | `README.md` | includes D1 creation, secrets, custom-domain + HTTPS steps, backup/restore |
| Booking form | Live; server-side validation + rate limit | empty payload → `400 "Please enter your full name."` |
| Cross-site POST protection | Live | foreign `Origin` → `403 "Invalid origin."` |
| Admin data protected | Live | `GET /api/leads` signed out → `401 "Not signed in."` |
| WhatsApp buttons | Live, 3 of them (header, footer, floating) | all `wa.me/966599814787` with prefilled greeting; **0** `tel:` links |
| Navigation | Live; mobile menu opens (6 items) | Batches/Blog links hidden while those sections are empty |
| Mobile layout (390px) | No horizontal overflow; hero form 359px wide, fully visible | floating WhatsApp button stays on screen |

## Things you must do manually

1. **Domain.** No domain is attached yet; the site is only on the freebuff.site
   subdomain. Buy one (see README "Costs"), point its nameservers at Cloudflare,
   then add it as a custom domain. HTTPS is issued automatically. Nothing in the
   code needs editing — all URLs are derived from the request.
2. **GitHub.** This folder is now a git repository with one commit, but there is
   no remote: the GitHub CLI is not installed here and no account is connected,
   so the push itself has to be authorised by you. Create an empty **private**
   repo, then:
   ```bash
   git remote add origin https://github.com/<you>/<repo>.git
   git branch -M main && git push -u origin main
   ```
   `.gitignore` already excludes every secret file.
3. **Edit password.** `ADMIN_PASSWORD` is set on the current Freebuff deployment
   only. On your own Cloudflare account you must run
   `npx wrangler secret put ADMIN_PASSWORD` again with a new value.
4. **Data copy (if you leave Freebuff).** The content and any leads live in
   Freebuff's D1 database. Before switching hosts, export them:
   `npx wrangler d1 export … --remote` requires Cloudflare credentials for that
   account, so either ask for the export through Freebuff, or copy the content
   as JSON from `/api/content` and re-save it in the new editor.

## Unverified or placeholder business information

These are shown publicly today but were never confirmed verbatim by Tahir, or
are stand-ins. Nothing here was invented beyond his brief; blanks are hidden.

| Item | Current value | Why it needs confirming |
| --- | --- | --- |
| Email | `reviewedbythesea@gmail.com` | Not a studio-looking address and plausibly a personal/typo address. Confirm before launch — it is the reply-to for enquiries. |
| Photography | `public/assets/hero.jpg`, `logo.webp` | Generic brand imagery, not photos of Tahir. He asked about professional photos in the intake form; replace when supplied. |
| Address / hours / footer note | empty | Correctly hidden. Add only if he wants them public. |
| Social profiles | all empty | Hidden. Add real URLs. |
| Live batches | none | Section and nav link hidden until dates/times exist. |
| Blog / updates | none | Section and nav link hidden. |
| Stats counters | none | Hidden. |
| Prices | SAR 25 per session, SAR 500 for the 3-month programme | From Tahir's brief; confirm they are current and inclusive of any VAT. |
| Copyright | "© 2026 Arabic Speaking Studio with Tahir" | Fine, but confirm the trading name wording. |
| Discovery/intake form | publicly reachable at `/discovery.html` | This is *your* onboarding questionnaire ("Arabic Academy Website — Information Form"), not a customer page. It is unlinked but public — delete it before launch if it should not be found. |

## Recurring costs

- Domain: ~US$10–15/year (.com), ~US$25–40/year (.com.sa). Only unavoidable cost.
- Cloudflare Workers + D1 free tier: 100k requests/day, 5 GB D1 — this site uses
  ~3,300 requests/month, so it stays free.
- WhatsApp Cloud API: only if lead notifications are enabled; Meta bills per
  conversation. Currently disabled.
- Nothing in this repository requires a paid subscription.

## Remaining Freebuff dependencies

Only hosting and the D1 instance created through Freebuff Sites. The application
code itself has none: with a Cloudflare account, `wrangler d1 create` +
`wrangler secret put ADMIN_PASSWORD` + `wrangler deploy` reproduces the whole
site. Freebuff-specific files are limited to `deploy.json` (the Sites manifest),
which a plain `wrangler deploy` ignores.
