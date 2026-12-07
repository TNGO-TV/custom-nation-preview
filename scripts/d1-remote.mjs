/**
 * A D1Database-shaped adapter over the Cloudflare D1 REST API, for deliberate one-off steps run outside the
 * Worker (deploy-time schema, workspace migration). Needs CLOUDFLARE_API_TOKEN with D1 edit permission.
 * Never logs the token.
 */
const DEFAULT_ACCOUNT_ID = "d7000a5708fdeb67be6e21ee40e9105e";
const DEFAULT_DATABASE_ID = "479d4c1b-432b-4491-ac74-c78428e83401"; // custom-nation-d1

export function remoteD1({
  token = process.env.CLOUDFLARE_API_TOKEN,
  accountId = process.env.CLOUDFLARE_ACCOUNT_ID || DEFAULT_ACCOUNT_ID,
  databaseId = process.env.D1_DATABASE_ID || DEFAULT_DATABASE_ID,
} = {}) {
  if (!token) throw new Error("CLOUDFLARE_API_TOKEN is not set.");
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/query`;
  let queries = 0;

  async function query(sql, params = []) {
    queries += 1;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ sql, params }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || body.success === false) {
      const message = (body.errors || []).map((e) => e.message).join("; ") || `HTTP ${response.status}`;
      throw new Error(`D1 query failed: ${message}`);
    }
    const result = Array.isArray(body.result) ? body.result[0] : body.result;
    return { results: result?.results ?? [], meta: result?.meta ?? {} };
  }

  function statement(sql, args = []) {
    return {
      bind: (...values) => statement(sql, values.map((v) => (v === undefined ? null : typeof v === "boolean" ? Number(v) : v))),
      async first(column) {
        const { results } = await query(sql, args);
        const row = results[0] ?? null;
        if (!row) return null;
        return column ? row[column] : row;
      },
      async all() {
        const { results, meta } = await query(sql, args);
        return { success: true, results, meta };
      },
      async run() {
        const { meta } = await query(sql, args);
        return { success: true, meta };
      },
      _sql: sql,
      _args: args,
    };
  }

  return {
    prepare: (sql) => statement(sql),
    async batch(statements) {
      const out = [];
      for (const s of statements) out.push(await s.run());
      return out;
    },
    async exec(sql) {
      await query(sql);
    },
    get queryCount() {
      return queries;
    },
  };
}
