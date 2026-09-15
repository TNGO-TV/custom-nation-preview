import { readFileSync, writeFileSync } from "node:fs";
// Retain Wrangler's generated binding and D1 declarations without changing browser DOM types.
const source = readFileSync("worker-configuration.d.ts", "utf8");
const env = source.slice(
  source.indexOf("interface __BaseEnv_Env"),
  source.indexOf("\ninterface Env extends __BaseEnv_Env {}"),
);
const start = source.indexOf("interface D1Meta {");
const end =
  source.indexOf(
    "\n}",
    source.indexOf("declare abstract class D1PreparedStatement {"),
  ) + 2;
if (start < 0 || end <= start || !env.includes("DB: D1Database"))
  throw new Error("Wrangler type format changed; review the extraction.");
writeFileSync(
  "server/cloudflare-bindings.d.ts",
  "/* eslint-disable */\n// Generated from Wrangler runtime types by scripts/cms-binding-types.mjs.\n// Regenerate: wrangler types && node scripts/cms-binding-types.mjs\n// D1 declarations Copyright Cloudflare; Apache-2.0.\n" +
    env +
    "\n" +
    source.slice(start, end).replace(/[ \t]+$/gm, "") +
    '\ndeclare module "cloudflare:workers" { export const env: Cloudflare.Env; }\n',
);
