import { buildSpecSections, emptyBuild, type RifleBuild, type SpecSection } from "./rifle-builder.ts";

/**
 * Turns a rifle build into one Odoo quotation line per part.
 *
 * Every Custom Nation product in Odoo is a standalone product whose name carries its options
 * (e.g. "ARC Coup De Grâce Bolt Action — Right Hand, Short Action, .473 Standard Bolt Face, 20 MOA").
 * Each part becomes a query: name terms that must all appear, terms that rule a product out,
 * and tie-break preferences. One product left = a priced product line. None or several = a note
 * line on the quotation so staff choose the product by hand. Nothing is guessed.
 *
 * All builder actions are Remington 700 footprint, so chassis and stocks resolve to the Rem 700 versions.
 */

export type PartQuery = {
  part: string;
  /** The client's choices for this part, one per line, written onto the quotation line. */
  description: string;
  /** All must appear in the product name (case-insensitive). Empty = no Odoo product for this choice. */
  terms: string[];
  exclude?: string[];
  prefer?: string[];
};

export type CatalogueProduct = { id: number; name: string; default_code?: string | false };

export type PartMatch =
  | { part: string; description: string; status: "matched"; product: CatalogueProduct }
  | { part: string; description: string; status: "ambiguous"; candidates: CatalogueProduct[] }
  | { part: string; description: string; status: "missing" };

function parseBuild(raw: unknown): RifleBuild | null {
  if (!raw) return null;
  try {
    const value = typeof raw === "string" ? (JSON.parse(raw) as unknown) : raw;
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    return { ...emptyBuild(), ...(value as Partial<RifleBuild>) };
  } catch {
    return null;
  }
}

const hand = (b: RifleBuild) => (b.actionHand === "Left" ? "Left" : "Right");
const short = (b: RifleBuild) => b.actionLength !== "Long";

const GRAYBOE_MODEL: Record<string, string> = {
  flagstaff: "Grayboe Flagstaff",
  halo: "Grayboe Halo",
  "phoenix-2": "Grayboe Phoenix",
  core: "Grayboe Core",
};
const GRAYBOE_COLOUR: Record<string, string> = {
  black: "Black",
  timber: "Timber Camo",
  sonoran: "Sonoran Camo",
  alpine: "Alpine Camo",
  pine: "Pine Camo",
  "black-web": "Black w/ Gray Web",
  "olive-web": "Olive w/ Black Web",
  "tan-web": "Tan w/ Black Web",
  woodland: "Woodland Camo",
  orange: "Hunter Orange",
  dune: "Dune Camo",
  gap: "GAP Sponge Camo",
  ranger: "Ranger Green",
  kodiak: "Kodiak Brown",
  gunner: "Gunner Gray",
};
const MDT_MODEL: Record<string, { name: string; system?: boolean }> = {
  elite: { name: "ACC Elite" },
  "premier-gen-2": { name: "ACC Premier Gen2" },
  hnt26: { name: "HNT-26" },
  "tmbr-core": { name: "TMBR" },
  drt: { name: "DRT System", system: true },
};
const MDT_COLOUR: Record<string, string> = {
  black: "BLK",
  fde: "FDE",
  "titanium-blue": "TBL",
  "charcoal-green": "CCG",
  "black-carbon-fibre": "BCF",
  "cobalt-green": "CKG",
};

/** ".473 308" → ".473"; ".535 Mag" → ".535". */
function boltFace(value: string) {
  return value.trim().split(/\s+/)[0] || "";
}

/** IBI HMB and Lone Peak name the bolt face by cartridge family. */
function cartridgeFamily(value: string) {
  if (/223/.test(value)) return "223";
  if (/308|\.47|\.48/.test(value)) return "308";
  if (/mag|\.535|\.540/i.test(value)) return "Magnum";
  return "";
}

function rowsText(section: SpecSection | undefined) {
  return (section?.rows || [])
    .filter(([label]) => label !== "Ref")
    .map(([label, value]) => `${label}: ${value}`)
    .join("\n");
}

/** One query per part of a rifle build. Returns [] when the quote has no build. */
export function buildPartQueries(rawBuild: unknown): PartQuery[] {
  const b = parseBuild(rawBuild);
  if (!b) return [];
  const sections = buildSpecSections(b);
  const section = (title: string) => sections.find((s) => s.title === title);
  const queries: PartQuery[] = [];
  const H = hand(b);

  if (b.stockFamily) {
    const description = rowsText(section("Stock"));
    let q: Omit<PartQuery, "part" | "description"> = { terms: [] };
    if (b.stockFamily === "arc") {
      q = { terms: ["ARC Xylo Chassis", `${H} Hand`, short(b) ? "Short Action" : "Long Action"] };
    } else if (b.stockFamily === "grayboe" && GRAYBOE_MODEL[b.stockModel]) {
      const terms = [GRAYBOE_MODEL[b.stockModel], `${H} Hand`];
      if (GRAYBOE_COLOUR[b.stockColour]) terms.push(GRAYBOE_COLOUR[b.stockColour]);
      if (b.stockModel === "phoenix-2") terms.push(short(b) ? "Rem 700 SA" : "Rem 700 LA");
      q = { terms };
    } else if (b.stockFamily === "mdt" && MDT_MODEL[b.stockModel]) {
      const model = MDT_MODEL[b.stockModel];
      const terms = [`MDT Chassis - ${model.name}`, " - Rem 700 - ", short(b) ? " - SA - " : " - LA - ", b.actionHand === "Left" ? " - LH - " : " - RH - "];
      if (MDT_COLOUR[b.stockColour]) terms.push(` - ${MDT_COLOUR[b.stockColour]}`);
      q = { terms, exclude: model.system ? [] : ["System"] };
    } else if (b.stockFamily === "kroseg") {
      const row = Object.fromEntries(section("Stock")?.rows || []) as Record<string, string>;
      q = { terms: ["Kroseg", row.Model || "", row.Colour || ""].filter(Boolean) };
    }
    queries.push({ part: "Stock", description, ...q });
  }

  if (b.actionBrand) {
    const description = rowsText(section("Action"));
    const face = boltFace(b.actionBoltFace);
    const family = cartridgeFamily(b.actionBoltFace);
    const length = short(b) ? "Short" : "Long";
    let q: Omit<PartQuery, "part" | "description"> = { terms: [] };
    if (b.actionBrand === "arc") {
      q = { terms: ["Coup De Gr", "Bolt Action", `${H} Hand`, `${length} Action`, face].filter(Boolean), exclude: ["Lightweight"] };
    } else if (b.actionBrand === "ibi") {
      q = { terms: ["Ultimatum HMB", `${length} Action`, family === "Magnum" ? "Magnum" : family === "308" ? ".308" : family, "Tactical", ...(H === "Left" ? ["Left"] : [])].filter(Boolean), prefer: ["Matte"] };
    } else if (b.actionBrand === "hst") {
      q = { terms: ["HST Short Action A30s", face ? `Boltface ${face}` : "", ...(H === "Left" ? ["Left"] : [])].filter(Boolean), exclude: ["safety bolt shroud"] };
    } else if (b.actionBrand === "lone-peak") {
      const model = b.actionModel === "razor" ? "Razor" : "Fuzion";
      q = {
        terms: [`Lone Peak ${model} - `, ` - ${length} - `, H === "Left" ? " - LH - " : " - RH - ", family ? ` - ${family} - ` : ""].filter(Boolean),
        exclude: ["Fuzion-Ti", "Fuzion 338"],
        prefer: ["75°"],
      };
    } else if (b.actionBrand === "terminus") {
      const row = Object.fromEntries(section("Action")?.rows || []) as Record<string, string>;
      q = { terms: ["Terminus", row.Model || ""].filter(Boolean) };
    }
    queries.push({ part: "Action", description, ...q });
  }

  if (b.barrelBrand) {
    const description = rowsText(section("Barrel"));
    let q: Omit<PartQuery, "part" | "description"> = { terms: [] };
    const threaded = !/crown/i.test(b.barrelThread);
    const fluted = Boolean(b.barrelFluting) && b.barrelFluting !== "None";
    if (b.barrelBrand === "ibi") {
      if (b.barrelCalibre === "22 LR") {
        q = { terms: ["22LR Rimfire Prefits", b.barrelFamily === "carbon" ? "Carbon Hunter" : fluted ? "Fluted" : "Unfluted", threaded ? "Threaded" : "Crowned"], exclude: fluted && b.barrelFamily !== "carbon" ? ["Unfluted"] : [] };
      } else if (b.barrelFamily === "carbon") {
        q = { terms: ["Carbon Centrefire Prefits", /alpine/i.test(b.barrelContour) ? "Alpine" : "Hunter"] };
      } else {
        q = { terms: ["Steel Centrefire Prefits", fluted ? "Fluted" : "Unfluted", threaded ? "Threaded" : "Crowned"], exclude: fluted ? ["Unfluted"] : [] };
      }
    } else if (b.barrelBrand === "lothar-walther") {
      q = { terms: ["Lothar Walther"] };
    }
    queries.push({ part: "Barrel", description, ...q });
  }

  const trigger = section("Trigger");
  if (trigger) {
    const row = Object.fromEntries(trigger.rows) as Record<string, string>;
    const stage = b.triggerStage === "two" ? "Two Stage" : b.triggerStage === "single" ? "Single Stage" : "";
    const make = (row.Make || "").toLowerCase();
    let q: Omit<PartQuery, "part" | "description"> = { terms: [] };
    if (make === "triggertech") {
      const model = row.Model || "";
      const shoe = b.triggerLever === "flat" ? "Flat" : b.triggerLever === "round" ? "Curved" : "";
      q = {
        terms: ["Triggertech", model, stage].filter(Boolean),
        exclude: model === "Diamond" ? ["Rough"] : [],
        prefer: shoe ? [shoe] : [],
      };
    } else if (make && b.triggerKind !== "other") {
      q = { terms: [row.Make, row.Model, stage].filter(Boolean) };
    }
    queries.push({ part: "Trigger", description: rowsText(trigger), ...q });
  }

  const glass = section("Glass and accessories");
  for (const [, value] of glass?.rows || []) {
    queries.push({ part: "Glass and accessories", description: value, terms: [value] });
  }
  return queries;
}

const has = (name: string, term: string) => name.toLowerCase().includes(term.toLowerCase());

/** Pick the single product for a part from candidate products, or report none / several. */
export function matchPart(query: PartQuery, catalogue: readonly CatalogueProduct[]): PartMatch {
  const base = { part: query.part, description: query.description };
  if (!query.terms.length) return { ...base, status: "missing" };
  let hits = catalogue.filter(
    (product) => query.terms.every((term) => has(product.name, term)) && !(query.exclude || []).some((term) => has(product.name, term)),
  );
  for (const term of query.prefer || []) {
    if (hits.length <= 1) break;
    const preferred = hits.filter((product) => has(product.name, term));
    if (preferred.length) hits = preferred;
  }
  if (hits.length === 1) return { ...base, status: "matched", product: hits[0] };
  if (hits.length > 1) return { ...base, status: "ambiguous", candidates: hits.slice(0, 6) };
  return { ...base, status: "missing" };
}

/** Odoo sale.order.line create commands. Unmatched parts become note lines for staff. */
export function orderLineCommands(matches: readonly PartMatch[]): unknown[] {
  return matches.map((match) => {
    if (match.status === "matched") {
      return [
        0,
        0,
        {
          product_id: match.product.id,
          name: `${match.product.name}\n${match.description}`.trim(),
          product_uom_qty: 1,
          // Sales prices already include VAT; do not add exclusive sale tax.
          tax_ids: [[6, 0, []]],
        },
      ];
    }
    const why =
      match.status === "ambiguous"
        ? `Choose the product: ${match.candidates.map((c) => c.default_code || c.name).join(", ")}`
        : "No Odoo product for this choice yet: add the product and price this line.";
    return [0, 0, { display_type: "line_note", name: `${match.part.toUpperCase()}\n${match.description}\n${why}` }];
  });
}
