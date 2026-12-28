import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("local preview respects the loopback Vite default and leaves all interfaces opt-in", async () => {
  const { scripts } = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  const vite = await readFile(new URL("../vite.config.ts", import.meta.url), "utf8");
  assert.match(vite, /server:\s*\{\s*host: "127\.0\.0\.1"/);
  assert.doesNotMatch(scripts.dev, /--host(?:=|\s)|0\.0\.0\.0/);
  assert.match(scripts["dev:sandbox"], /npm run dev -- --host 0\.0\.0\.0/);
});
