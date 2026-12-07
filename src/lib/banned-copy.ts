/**
 * Unified banned-copy & owner-rule guardrails across Store, CMS, and SA–USA.
 *
 * Scopes:
 * - "store": strictest (also bans "in stock" / "out of stock", delivery choices, licence labels, VAT notes, stock counts)
 * - "cms":   public pages, brands, specials, news, hotspots (bans owner forbidden phrases, Grayboe Eagle, pricing build-up, stock counts)
 * - "usa":   SA–USA / RIG search copy (allows boolean "Available in the US", still bans numeric stock counts & pricing build-up)
 */

export type BannedCopyScope = "store" | "cms" | "usa";

export type BannedRule = {
  pattern: RegExp;
  reason: string;
  scopes: readonly BannedCopyScope[];
};

const ALL: readonly BannedCopyScope[] = ["store", "cms", "usa"];
const STORE_AND_CMS: readonly BannedCopyScope[] = ["store", "cms"];
const STORE_ONLY: readonly BannedCopyScope[] = ["store"];

export const BANNED_COPY_RULES: readonly BannedRule[] = [
  // Owner banned wording everywhere
  { pattern: /\bby hand\b/i, reason: 'Avoid "by hand" wording.', scopes: ALL },
  { pattern: /\bmakers\b/i, reason: 'Avoid "Makers" wording.', scopes: ALL },
  { pattern: /price on request/i, reason: 'Use "Get Quote" instead of "Price on request".', scopes: ALL },
  { pattern: /\bgrayboe\s+eagle\b/i, reason: "The Grayboe Eagle stock must never appear anywhere on the site.", scopes: ALL },

  // Pricing build-up / public rate-card bans (Rule 4)
  { pattern: /\bVAT\b/i, reason: "Never show VAT wording or VAT build-ups publicly.", scopes: ALL },
  { pattern: /\bincl(?:uding|\.)?\s+(?:vat|tax)\b/i, reason: "Never show tax/VAT notes publicly.", scopes: ALL },
  { pattern: /\bad\s+valorem\b/i, reason: "Never expose ad valorem rates publicly.", scopes: ALL },
  { pattern: /\bmargin\s+multiplier\b/i, reason: "Never expose margin multipliers publicly.", scopes: ALL },
  { pattern: /\bimport\s+duty\b|\bduty\s*%|\bduty\s+rate\b/i, reason: "Never expose duty percentages or build-ups publicly.", scopes: ALL },
  { pattern: /\bdistributor\s+discount\b/i, reason: "Never expose distributor discounts publicly.", scopes: ALL },

  // Numeric stock counts banned everywhere (including /usa)
  { pattern: /\bstock\s+count\b/i, reason: "Never show stock counts.", scopes: ALL },
  { pattern: /\bstock\s*:?\s*\d/i, reason: "Never show numeric stock counts.", scopes: ALL },
  { pattern: /\b(?:only\s+)?\d+\s+(?:left|remaining|in\s+stock|units?\s+(?:available|in\s+stock|left))(?![-\w])/i, reason: "Never show numeric stock counts.", scopes: ALL },

  // Store & CMS stock status bans (boolean "Available in the US" stays allowed on /usa)
  { pattern: /\bin\s+stock\b/i, reason: 'Avoid "in stock" labels on Store/CMS pages.', scopes: STORE_AND_CMS },
  { pattern: /\bout\s+of\s+stock\b/i, reason: 'Avoid "out of stock" labels on Store/CMS pages.', scopes: STORE_AND_CMS },

  // Store-specific owner rules (no delivery choices, no pay on delivery, no licence labels)
  { pattern: /\blicen[cs]e\s+required\b/i, reason: "Do not add licence-required badges on store products.", scopes: STORE_ONLY },
  { pattern: /\bdelivery\s+option/i, reason: "Do not show delivery options in the Store.", scopes: STORE_ONLY },
  { pattern: /\bchoose\s+(?:a\s+|your\s+)?(?:delivery|collection|shipping)\b/i, reason: "Do not offer delivery or collection choices.", scopes: STORE_ONLY },
  {
    pattern: /\b(?:deliver(?:y|ies|ed)?|ship(?:ping)?|collect(?:ion)?|pick[- ]?up|courier)\s*(?:or|\/|&|and|,)\s*(?:deliver(?:y|ies|ed)?|ship(?:ping)?|collect(?:ion)?|pick[- ]?up|courier)\b/i,
    reason: "Do not offer delivery, courier, or pick-up choices.",
    scopes: STORE_ONLY,
  },
  {
    pattern: /\b(?:delivery|shipping|collection|pick[- ]?up|courier)\s+(?:options?|choices?|methods?)\b/i,
    reason: "Do not offer delivery, courier, or pick-up choices.",
    scopes: STORE_ONLY,
  },
  { pattern: /\bpay\s+on\s+(?:collection|delivery)\b/i, reason: "Payment is EFT by invoice only — never pay on delivery/collection.", scopes: STORE_ONLY },
];

/** Returns human-readable violation messages for any banned copy in the given scope. */
export function checkBannedCopy(text: string, scope: BannedCopyScope = "cms"): string[] {
  if (!text) return [];
  const hits: string[] = [];
  for (const rule of BANNED_COPY_RULES) {
    if (!rule.scopes.includes(scope)) continue;
    if (rule.pattern.test(text)) hits.push(rule.reason);
  }
  return hits;
}

/** Recursively collect string values from any structured JSON object to check banned copy cleanly. */
export function checkBannedCopyDeep(value: unknown, scope: BannedCopyScope = "cms", path = ""): string[] {
  const hits: string[] = [];
  if (typeof value === "string") {
    for (const reason of checkBannedCopy(value, scope)) {
      hits.push(path ? `${path}: ${reason}` : reason);
    }
    return hits;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => {
      hits.push(...checkBannedCopyDeep(item, scope, path ? `${path}[${idx}]` : `[${idx}]`));
    });
    return hits;
  }
  if (value && typeof value === "object") {
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      // Skip raw URLs / IDs / technical metadata keys
      if (key === "id" || key === "src" || key === "url" || key === "href" || key === "sourceUrl" || key === "slug") continue;
      hits.push(...checkBannedCopyDeep(nested, scope, path ? `${path}.${key}` : key));
    }
  }
  return hits;
}
