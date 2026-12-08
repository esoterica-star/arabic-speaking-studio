#!/usr/bin/env node
/**
 * Exports content + student enquiries from an existing deployment so they can
 * be loaded into a new Cloudflare D1 database.
 *
 *   node scripts/export-freebuff.mjs [sourceUrl]
 *
 * The admin password is read from ADMIN_PASSWORD, or from .dev.vars, and is
 * never printed.
 *
 * Writes:
 *   seed/content.json / seed/content.sql   (public content)
 *   seed/leads.json   / seed/leads.sql      (enquiries — personal data, gitignored)
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";

const source = (process.argv[2] || "https://arabic-speaking-studio-with-tahir-xlmd4c.freebuff.site").replace(/\/+$/, "");

async function password() {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  try {
    const raw = await readFile(".dev.vars", "utf8");
    const line = raw.split(/\r?\n/).find((l) => l.startsWith("ADMIN_PASSWORD="));
    if (line) return line.slice("ADMIN_PASSWORD=".length).trim();
  } catch {
    /* no .dev.vars */
  }
  return promptHidden("Password of the OLD site's editor (not echoed): ");
}

/** Reads a line from the terminal without echoing it. */
function promptHidden(question) {
  return new Promise((resolve) => {
    process.stdout.write(question);
    const stdin = process.stdin;
    const wasRaw = typeof stdin.isRaw === "boolean" ? stdin.isRaw : false;
    stdin.resume();
    if (stdin.setRawMode) stdin.setRawMode(true);
    let buf = "";
    const finish = (value) => {
      if (stdin.setRawMode) stdin.setRawMode(wasRaw);
      stdin.pause();
      stdin.removeListener("data", onData);
      process.stdout.write("\n");
      resolve(value.trim());
    };
    const onData = (chunk) => {
      for (const ch of chunk.toString()) {
        if (ch === "\r" || ch === "\n") return finish(buf);
        if (ch === "\u0003") {
          process.stdout.write("\n");
          process.exit(1);
        }
        if (ch === "\u007f" || ch === "\b") {
          buf = buf.slice(0, -1);
          continue;
        }
        buf += ch;
      }
    };
    stdin.on("data", onData);
  });
}

const pw = await password();
const origin = source;

async function login() {
  const res = await fetch(`${origin}/api/login`, {
    method: "POST",
    headers: { "content-type": "application/json", origin },
    body: JSON.stringify({ password: pw }),
  });
  if (!res.ok) throw new Error(`Login failed: HTTP ${res.status}`);
  const cookie = res.headers.getSetCookie?.()[0] || res.headers.get("set-cookie");
  if (!cookie) throw new Error("Login succeeded but no session cookie was returned.");
  return cookie.split(";")[0];
}

const contentRes = await fetch(`${origin}/api/content`, { headers: { accept: "application/json" } });
if (!contentRes.ok) throw new Error(`Content export failed: HTTP ${contentRes.status}`);
const { version, doc } = await contentRes.json();

const cookie = await login();
const leadsRes = await fetch(`${origin}/api/leads`, { headers: { cookie, accept: "application/json" } });
if (!leadsRes.ok) throw new Error(`Enquiry export failed: HTTP ${leadsRes.status}`);
const { leads } = await leadsRes.json();

const esc = (v) => (v === null || v === undefined ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);
const now = new Date().toISOString();

const leadsSql = leads.length
  ? `-- Student enquiries exported from ${origin} on ${now}
DELETE FROM leads;
${leads
  .map(
    (l) =>
      `INSERT INTO leads (id, name, email, phone, note, created_at) VALUES (${Number(l.id)}, ${esc(l.name)}, ${esc(l.email)}, ${esc(l.phone)}, ${esc(l.note)}, ${esc(l.created_at)});`
  )
  .join("\n")}
`
  : `-- No enquiries existed at export time (${now})\n`;

await mkdir("seed", { recursive: true });
await writeFile("seed/leads.json", JSON.stringify(leads, null, 2) + "\n");
await writeFile("seed/leads.sql", leadsSql);

console.log(`Content: version ${version}, schema ${doc.schema}`);
console.log(`Enquiries exported: ${leads.length}`);
console.log("Wrote seed/leads.json and seed/leads.sql (gitignored — contains personal data).");
