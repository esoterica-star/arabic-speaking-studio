#!/usr/bin/env node
/**
 * Snapshots the published site content so it can be re-created on a new host.
 *
 *   node scripts/snapshot-content.mjs [sourceUrl]
 *
 * Writes:
 *   seed/content.json  — the exact document stored in D1 today
 *   seed/content.sql   — INSERT statement to load it into a fresh D1
 *
 * Then, against your own Cloudflare account:
 *   npx wrangler d1 execute tahir-arabic-studio --remote --file=./seed/content.sql
 */

import { mkdir, writeFile } from "node:fs/promises";

const source =
  process.argv[2] || "https://arabic-speaking-studio-with-tahir-xlmd4c.freebuff.site";

const res = await fetch(`${source.replace(/\/+$/, "")}/api/content`, {
  headers: { accept: "application/json" },
});
if (!res.ok) {
  console.error(`Could not read content: HTTP ${res.status}`);
  process.exit(1);
}

const { version, doc } = await res.json();
if (!doc || typeof doc !== "object") {
  console.error("Unexpected response: no content document.");
  process.exit(1);
}

const json = JSON.stringify(doc);
const sqlString = json.replace(/'/g, "''");
const now = new Date().toISOString();

const sql = `-- Arabic Speaking Studio with Tahir — content snapshot
-- Source: ${source}  (content version ${version}, schema ${doc.schema})
-- Generated: ${now}
DELETE FROM content WHERE id = 'site';
INSERT INTO content (id, doc, version, updated_at)
VALUES ('site', '${sqlString}', ${Number(version) || 1}, '${now}');
`;

await mkdir("seed", { recursive: true });
await writeFile("seed/content.json", JSON.stringify({ version, doc }, null, 2) + "\n");
await writeFile("seed/content.sql", sql);

console.log(`Saved seed/content.json and seed/content.sql (version ${version}, schema ${doc.schema}).`);
console.log(`Size: ${(json.length / 1024).toFixed(1)} KiB`);
