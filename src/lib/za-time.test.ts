import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { formatZaDate, formatZaDateTime, formatZaShortDate, zaDateISO, zaYear } from "./za-time.ts";

test("SAST formatting crosses midnight correctly", () => {
  // 22:30 UTC is 00:30 the next day in Johannesburg.
  assert.equal(formatZaDate("2026-12-06T22:30:00Z"), "7 December 2026");
  assert.equal(formatZaShortDate("2026-12-06T22:30:00Z"), "07 Dec 2026");
  assert.equal(formatZaDate("2026-12-06"), "6 December 2026");
  assert.equal(zaYear(new Date("2026-12-31T22:30:00Z")), 2027);
  assert.equal(zaDateISO(new Date("2026-12-31T22:30:00Z")), "2027-01-01");
  assert.equal(formatZaDate(""), "");
  assert.equal(formatZaDate("not a date"), "not a date");
});

test("output is identical whatever the process time zone is", () => {
  const script = `
    const m = await import(${JSON.stringify(new URL("./za-time.ts", import.meta.url).href)});
    const xs = ["2026-12-06T22:30:00Z", "2026-12-31T22:30:00Z", "2026-06-01", "2026-03-01T01:15:00+02:00"];
    console.log(JSON.stringify([
      ...xs.map((x) => m.formatZaDate(x)),
      ...xs.map((x) => m.formatZaDateTime(x)),
      m.zaYear(new Date("2026-12-31T22:30:00Z")),
    ]));`;
  const outputs = ["America/Los_Angeles", "UTC", "Africa/Johannesburg"].map((tz) =>
    execFileSync(process.execPath, ["--experimental-strip-types", "--input-type=module", "-e", script], {
      env: { ...process.env, TZ: tz },
      encoding: "utf8",
    }).trim(),
  );
  assert.equal(outputs[0], outputs[1]);
  assert.equal(outputs[1], outputs[2]);
  assert.ok(formatZaDateTime("2026-12-06T22:30:00Z").includes("00:30"));
});

function walk(dir: string, out: string[] = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(name) && !name.includes(".test.")) out.push(p);
  }
  return out;
}

test("no date or year is formatted in src/ without the South African time zone", () => {
  const offenders: string[] = [];
  for (const file of walk(new URL("..", import.meta.url).pathname)) {
    if (file.endsWith("za-time.ts")) continue;
    const lines = readFileSync(file, "utf8").split("\n");
    lines.forEach((line, i) => {
      const where = `${file}:${i + 1}`;
      if (/\.getFullYear\(\)|\.getMonth\(\)|\.getDate\(\)|\.getHours\(\)|\.getDay\(\)/.test(line)) offenders.push(where);
      if (/\.toLocale(Date|Time)String\(/.test(line)) offenders.push(where);
      if (/Date\([^)]*\)\.toLocaleString\(/.test(line) && !line.includes("timeZone")) offenders.push(where);
      if (/new Intl\.DateTimeFormat\(/.test(line) && !/timeZone/.test(lines.slice(i, i + 8).join(" "))) offenders.push(where);
    });
  }
  assert.deepEqual(offenders, []);
});
