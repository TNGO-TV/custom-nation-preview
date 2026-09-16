import { readFileSync, writeFileSync } from "node:fs";
import { parseContent, kindSchema } from "./cms-schema.ts";

const [input, output] = process.argv.slice(2);
if (!input || !output || !output.endsWith(".sql"))
  throw new Error(
    "Usage: node scripts/cms-import.mjs reviewed-editorial.json /tmp/reviewed-editorial.sql",
  );
const rows = JSON.parse(readFileSync(input, "utf8")).records;
if (!Array.isArray(rows) || rows.length > 2000)
  throw new Error("Expected at most 2000 reviewed editorial records.");
const quote = (value) =>
  value === null ? "NULL" : "'" + String(value).replaceAll("'", "''") + "'";
const statements = [
  "-- REVIEW BEFORE APPLYING. Editorial rows only; existing rows are never overwritten.",
];
const seen = new Set();
let skipped = 0;
for (const row of rows) {
  if (!kindSchema.safeParse(row.kind).success || !row.slug || row.draft == null) {
    skipped++;
    continue;
  }
  const key = `${row.kind}:${row.slug}`;
  if (seen.has(key)) throw new Error(`Duplicate entry ${key}`);
  seen.add(key);
  const draft = parseContent(row.kind, row.slug, row.draft);
  const published = row.published
    ? parseContent(row.kind, row.slug, row.published)
    : null;
  const values = [
    row.kind,
    row.slug,
    JSON.stringify(draft),
    published ? JSON.stringify(published) : null,
    new Date().toISOString(),
    "reviewed-editorial-import",
  ];
  statements.push(
    `INSERT INTO cn_editorial_records (kind,slug,revision,draft_json,published_json,updated_at,updated_by,last_action) VALUES (${quote(values[0])},${quote(values[1])},1,${values.slice(2).map(quote).join(",")},'import') ON CONFLICT(kind,slug) DO NOTHING;`,
  );
}
writeFileSync(output, statements.join("\n") + "\n", { mode: 0o600 });
console.log(
  JSON.stringify({
    editorialRecords: seen.size,
    excludedUnsupportedKinds: skipped,
    output,
  }),
);
