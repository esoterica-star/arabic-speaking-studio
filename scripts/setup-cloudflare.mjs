#!/usr/bin/env node
/**
 * One-command setup for this site on your own Cloudflare account (free plan).
 *
 *   npm run setup
 *
 * It will:
 *   1. sign you in to Cloudflare in the browser (only if not already signed in)
 *   2. create the D1 database if it does not exist
 *   3. write the real database id into wrangler.jsonc
 *   4. create the tables
 *   5. deploy the Worker
 *   6. store ADMIN_PASSWORD as an encrypted Worker secret (typed at a prompt)
 *   7. load Tahir's current content from seed/content.sql
 *
 * It prints no secrets and creates nothing that costs money.
 */

import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const DB_NAME = "tahir-arabic-studio";
const PLACEHOLDER = "00000000-0000-0000-0000-000000000000";

const step = (n, text) => console.log(`\n[${n}] ${text}`);
const die = (msg) => {
  console.error(`\n✗ ${msg}`);
  process.exit(1);
};

function run(cmd, args, { capture = false, allowFail = false } = {}) {
  const res = spawnSync(cmd, args, {
    stdio: capture ? ["ignore", "pipe", "pipe"] : "inherit",
    shell: process.platform === "win32",
    encoding: "utf8",
  });
  if (res.error) return { ok: false, status: -1, out: String(res.error.message) };
  const out = `${res.stdout || ""}${res.stderr || ""}`;
  if (!allowFail && res.status !== 0) {
    if (capture) process.stdout.write(out);
    die(`Command failed: ${cmd} ${args.join(" ")} (exit ${res.status})`);
  }
  return { ok: res.status === 0, status: res.status, out };
}

const wrangler = (args, opts) => run("npx", ["wrangler", ...args], opts);

/* 1 — authentication ------------------------------------------------------ */

step(1, "Checking Cloudflare sign-in");
const who = wrangler(["whoami"], { capture: true, allowFail: true });
if (/not authenticated|not logged in/i.test(who.out)) {
  console.log("   Not signed in — a browser window will open so you can authorise Cloudflare.");
  wrangler(["login"]);
} else {
  console.log("   Already signed in.");
}
const who2 = wrangler(["whoami"], { capture: true });
const accountLine = who2.out.split("\n").find((l) => /@|Account/i.test(l));
if (accountLine) console.log(`   ${accountLine.trim()}`);

/* 2 — database ------------------------------------------------------------ */

step(2, `Creating the D1 database "${DB_NAME}" (free tier)`);

let config = readFileSync("wrangler.jsonc", "utf8");
let databaseId = null;

const existing = config.match(/"database_id":\s*"([^"]+)"/);
const d1List = wrangler(["d1", "list", "--json"], { capture: true, allowFail: true });
if (d1List.ok) {
  try {
    const list = JSON.parse(d1List.out.slice(d1List.out.indexOf("[")));
    const found = list.find((d) => d.name === DB_NAME);
    if (found) databaseId = found.uuid || found.database_id;
  } catch {
    /* output was not JSON; fall through to create */
  }
}

if (databaseId) {
  console.log(`   Database already exists: ${databaseId}`);
} else {
  const created = wrangler(["d1", "create", DB_NAME], { capture: true, allowFail: true });
  const match = created.out.match(/database_id"?\s*[=:]\s*"([0-9a-f-]{36})"/i);
  if (match) {
    databaseId = match[1];
  } else if (/already exists/i.test(created.out)) {
    die("A database with that name exists but its id could not be read. Run `npx wrangler d1 list` and paste the id into wrangler.jsonc.");
  } else {
    process.stdout.write(created.out);
    die("Could not create the database. Read the message above — usually this is a missing D1 permission on the session.");
  }
  console.log(`   Created: ${databaseId}`);
}

if (existing && existing[1] === databaseId) {
  console.log("   wrangler.jsonc already points at this database.");
} else {
  if (existing) {
    config = config.replace(existing[1], databaseId);
  } else {
    config = config.replace(
      /("d1_databases":\s*\[\s*\{\s*"binding":\s*"DB",\s*"database_name":\s*"[^"]+",)/,
      `$1\n      "database_id": "${databaseId}",`
    );
  }
  writeFileSync("wrangler.jsonc", config);
  console.log("   wrangler.jsonc updated with the real database id.");
}

/* 3 — tables and tables data ---------------------------------------------- */

step(3, "Creating the tables");
if (!existsSync("schema.sql")) die("schema.sql is missing from the project root.");
wrangler(["d1", "execute", DB_NAME, "--remote", "--file=./schema.sql"]);

/* 4 — deploy -------------------------------------------------------------- */

step(4, "Deploying the Worker (free plan, no paid bindings)");
wrangler(["deploy"]);

/* 5 — admin password ------------------------------------------------------ */

step(5, "Setting the admin password");
console.log("   You will be asked to type a password. It is stored encrypted by Cloudflare,");
console.log("   never written to a file and never shown again. Pick something new for this host.");
wrangler(["secret", "put", "ADMIN_PASSWORD"]);

/* 6 — content ------------------------------------------------------------- */

step(6, "Loading Tahir's current content");
if (existsSync("seed/content.sql")) {
  wrangler(["d1", "execute", DB_NAME, "--remote", "--file=./seed/content.sql"]);
} else {
  console.log("   seed/content.sql not found — run `npm run snapshot` first. Skipped.");
}

/* done -------------------------------------------------------------------- */

step("✓", "Done");
console.log(`
   Your site is live at:
     https://${DB_NAME}.<your-subdomain>.workers.dev

   Open it, then open /admin and sign in with the password you just set.
   If the content looks out of date, run:  npm run snapshot && npm run db:seed

   Tomorrow, after buying the domain: Cloudflare dashboard →
   Workers & Pages → ${DB_NAME} → Settings → Domains & Routes →
   Add → Custom domain → arabicwithtahir.com. HTTPS is automatic.
`);
