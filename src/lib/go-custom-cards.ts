/**
 * Go Custom product cards (Jonathan's brief, 12 Oct 2026): Barreled Actions, Actions, Barrels.
 *
 * Each card's price is "From R…": the lowest sellable Custom Nation (company 2) Odoo price of the
 * products whose name contains every `terms` entry and none of `exclude`. A combination card adds
 * up its parts. If any part has no product in Odoo yet, the card says "Price on request".
 * One indicative total only: no price build-up is ever shown to shoppers.
 */

import { ACTION_BOLT_FACE, GRAYBOE_MODELS, IBI_CARBON_CONTOURS, IBI_FLUTING, IBI_STAINLESS_CONTOURS, MDT_MODELS, type RifleBuild } from "./rifle-builder.ts";
import { IBI_CENTREFIRE_RIFLES, IBI_CENTREFIRE_SPEC, IBI_FINISHES, IBI_FIT_TYPES, IBI_RIMFIRE_RIFLES, IBI_RIMFIRE_SPEC } from "./ibi-quote.ts";

export type GoCustomKind = "barreled-actions" | "actions" | "barrels" | "specials" | "builds";

/** A choice on the card. `options` = dropdown; no options = typed answer (e.g. calibre). */
export type OptionField = {
  key: string;
  label: string;
  options?: readonly string[];
  /** Options that depend on another field's answer (e.g. Grayboe colours per model). */
  optionsBy?: { field: string; options: Record<string, readonly string[]> };
};

/** The options to show for a field given the answers so far. */
export function fieldOptions(field: OptionField, sel: Record<string, string>): readonly string[] | undefined {
  if (field.optionsBy) return field.optionsBy.options[sel[field.optionsBy.field] || ""] ?? [];
  return field.options;
}
export type OptionGroup = { title: "Stock" | "Action" | "Barrel" | "Trigger" | "Options"; part?: number; fields: OptionField[] };

export type PriceRule = { terms: string[]; exclude?: string[] };

export type CardPart = { label: string; rule: PriceRule };

export type GoCustomCard = {
  id: string;
  kind: GoCustomKind;
  brand: string;
  title: string;
  image: string | null;
  /** For combinations: the parts, shown as "+" lines on the card. Single products have one part. */
  parts: CardPart[];
  /** Brand page for "More on…" link. */
  href?: string;
  /** Short description (site copy, brand houses). */
  blurb: string;
  /** Combinations: one photo per part (null = photo to come); last entry may be a pair for "TriggerTech or Timney". */
  thumbs?: Array<string | null | [string, string]>;
  /** Option selectors shown under the price; `part` ties a group to parts[part]. */
  groups: OptionGroup[];
  /** Rifle-builder ids per part, so the quote gets the labelled build + one Odoo line per part. */
  builder?: Partial<Record<"stock" | "action" | "barrel" | "trigger", Partial<RifleBuild>>>;
};

const P = "/images/configurator";

const RULE = {
  cdg: { terms: ["Coup De Gr", "Bolt Action"], exclude: ["Lightweight"] },
  hmbTactical: { terms: ["Ultimatum HMB", "Tactical"] },
  deuce: { terms: ["Deuce 2.0"] },
  hstA30: { terms: ["HST Short Action A30 "] },
  hstA30s: { terms: ["HST Short Action A30s"] },
  zeus: { terms: ["Terminus", "Zeus"] },
  apollo: { terms: ["Terminus", "Apollo"] },
  fuzion: { terms: ["Lone Peak Fuzion - "] },
  razor: { terms: ["Lone Peak Razor - "] },
  ibiSteel: { terms: ["Steel Centrefire Prefits"] },
  ibiCarbon: { terms: ["Carbon Centrefire Prefits"] },
  ibiRimfire: { terms: ["22LR Rimfire"] },
  lothar: { terms: ["Lothar Walther"] },
  proof: { terms: ["Proof Research"], exclude: ["Grayboe"] },
  proofSteel: { terms: ["Proof Research", "Stainless"], exclude: ["Grayboe", "Carbon"] },
  proofPxt: { terms: ["Proof Research", "PXT"], exclude: ["Grayboe"] },
  timney: { terms: ["Timney"] },
  bix: { terms: ["Bix"] },
  diamond: { terms: ["Triggertech Diamond"], exclude: ["Rough"] },
  timneyHit: { terms: ["Timney", "HIT"] },
  xylo: { terms: ["ARC Xylo Chassis"] },
  arcBrake: { terms: ["ARC", "Muzzle Brake"] },
  ibiBrake: { terms: ["IBI", "Muzzle Brake"] },
  grayboe: { terms: ["Grayboe"], exclude: ["Proof Research", "Bag"] },
  mftBag: { terms: ["MFT", "Bag"] },
  mdtElite: { terms: ["MDT Chassis - ACC Elite"], exclude: ["System"] },
  mdtPremier: { terms: ["MDT Chassis - ACC Premier Gen2"], exclude: ["System"] },
  mdtHnt26: { terms: ["MDT Chassis - HNT-26"], exclude: ["System"] },
} satisfies Record<string, PriceRule>;

const part = (label: string, rule: PriceRule): CardPart => ({ label, rule });

const f = (key: string, label: string, options?: readonly string[]): OptionField => ({ key, label, options });
const STAGES = ["Single stage", "Two stage"];
const SHOES = ["Flat", "Curved"];
const LENGTH = ["Short", "Long"];
const HAND = ["Right", "Left"];

const actionGroup = (brand: keyof typeof ACTION_BOLT_FACE, part = 0, extra: OptionField[] = []): OptionGroup => ({
  title: "Action",
  part,
  fields: [...(brand === "hst" ? [] : [f("actionLength", "Length", LENGTH)]), f("actionHand", "Hand", HAND), f("actionBoltFace", "Bolt face", ACTION_BOLT_FACE[brand]), ...extra],
});
const finish = f("finish", "Finish", IBI_FINISHES);
const ibiSteel = (part = 1, fit = false): OptionGroup => ({
  title: "Barrel",
  part,
  fields: [
    ...(fit ? [f("fitType", "Fit", IBI_FIT_TYPES), f("rifle", "Rifle or action", IBI_CENTREFIRE_RIFLES)] : []),
    f("barrelCalibre", "Calibre"),
    f("barrelContour", "Contour", IBI_STAINLESS_CONTOURS),
    f("barrelLength", "Barrel length", IBI_CENTREFIRE_SPEC.lengths),
    f("twist", "Twist", IBI_CENTREFIRE_SPEC.twists),
    f("barrelThread", "Muzzle", IBI_CENTREFIRE_SPEC.muzzles),
    f("barrelFluting", "Fluting", IBI_FLUTING),
  ],
});
const ibiCarbon: OptionGroup = {
  title: "Options",
  part: 0,
  fields: [
    f("fitType", "Fit", IBI_FIT_TYPES),
    f("rifle", "Rifle or action", IBI_CENTREFIRE_RIFLES),
    f("barrelCalibre", "Calibre"),
    f("barrelContour", "Contour", IBI_CARBON_CONTOURS),
    f("barrelLength", "Barrel length", IBI_CENTREFIRE_SPEC.lengths),
    f("twist", "Twist", IBI_CENTREFIRE_SPEC.twists),
    f("barrelThread", "Muzzle", IBI_CENTREFIRE_SPEC.muzzles),
  ],
};
const ibiRimfire: OptionGroup = {
  title: "Options",
  part: 0,
  fields: [
    f("fitType", "Fit", IBI_FIT_TYPES),
    f("rifle", "Rifle or action", IBI_RIMFIRE_RIFLES),
    f("barrelContour", "Contour", IBI_RIMFIRE_SPEC.contours),
    f("barrelLength", "Barrel length", IBI_RIMFIRE_SPEC.lengths),
    f("twist", "Twist", IBI_RIMFIRE_SPEC.twists),
    f("barrelThread", "Muzzle", IBI_RIMFIRE_SPEC.muzzles),
  ],
};
/** Other barrel makers: no published contour chart here, so calibre and contour are typed. */
const otherBarrel = (part = 1, rifle = false): OptionGroup => ({
  title: part === 0 ? "Options" : "Barrel",
  part,
  fields: [
    ...(rifle ? [f("rifle", "Rifle or action")] : []),
    f("barrelCalibre", "Calibre"),
    f("barrelContour", "Contour"),
    f("barrelLength", "Barrel length", IBI_CENTREFIRE_SPEC.lengths),
    f("barrelThread", "Muzzle", IBI_CENTREFIRE_SPEC.muzzles),
  ],
});
const triggerGroup = (part: number, shoe: boolean): OptionGroup => ({ title: "Trigger", part, fields: [f("triggerStage", "Stage", STAGES), ...(shoe ? [f("triggerShoe", "Shoe", SHOES)] : [])] });
/** Specials: the client picks TriggerTech or Timney. */
const SPECIAL_TRIGGERS = ["TriggerTech Diamond", "TriggerTech Special", "Timney Calvin Elite", "Timney HIT"];
const specialTrigger: OptionGroup = { title: "Trigger", fields: [f("specialTrigger", "Trigger", SPECIAL_TRIGGERS), f("triggerStage", "Stage", STAGES)] };

/** Full rifle builds: stock / chassis choices. */
const colourNames = (models: typeof MDT_MODELS, id: string) => (models.find((m) => m.id === id)?.colours || []).map((c) => c.name);
const grayboeStock: OptionGroup = {
  title: "Stock",
  part: 0,
  fields: [
    f("stockModel", "Grayboe stock", GRAYBOE_MODELS.map((m) => m.name)),
    { key: "stockColour", label: "Colour", optionsBy: { field: "stockModel", options: Object.fromEntries(GRAYBOE_MODELS.map((m) => [m.name, m.colours.map((c) => c.name)])) } },
  ],
};
const mdtChassis = (id: string): OptionGroup => ({ title: "Stock", part: 0, fields: [f("stockColour", "Colour", colourNames(MDT_MODELS, id))] });
const xyloChassis: OptionGroup = { title: "Stock", part: 0, fields: [f("stockColour", "Grip", ["Walnut", "Black"])] };

const B = {
  cdg: { actionBrand: "arc", actionModel: "cdg" },
  hmb: { actionBrand: "ibi", actionModel: "hmb-tactical" },
  a30: { actionBrand: "hst", actionModel: "bolt-a", actionLength: "Short" },
  a30s: { actionBrand: "hst", actionModel: "bolt-b", actionLength: "Short" },
  zeus: { actionBrand: "terminus", actionModel: "zeus" },
  apollo: { actionBrand: "terminus", actionModel: "apollo" },
  fuzion: { actionBrand: "lone-peak", actionModel: "fuzion" },
  razor: { actionBrand: "lone-peak", actionModel: "razor" },
  ibiSteel: { barrelBrand: "ibi", barrelFamily: "stainless" },
  ibiCarbon: { barrelBrand: "ibi", barrelFamily: "carbon" },
  lothar: { barrelBrand: "lothar-walther" },
  diamond: { triggerBrand: "triggertech", triggerModel: "diamond" },
  timney: { triggerBrand: "timney" },
  bix: { triggerBrand: "bix-n-andy" },
  timneyHit: { triggerBrand: "timney", triggerModel: "hit" },
  xylo: { stockFamily: "arc", stockModel: "xylo" },
  grayboe: { stockFamily: "grayboe" },
  mdtElite: { stockFamily: "mdt", stockModel: "elite" },
  mdtPremier: { stockFamily: "mdt", stockModel: "premier-gen-2" },
  mdtHnt26: { stockFamily: "mdt", stockModel: "hnt26" },
} satisfies Record<string, Partial<RifleBuild>>;

export const GO_CUSTOM_CARDS: GoCustomCard[] = [
  // ── Barreled Actions ──
  {
    id: "cdg-ibi-timney",
    thumbs: [`${P}/am-01-american-rifle-company-coup-de-grace.png`, "/images/ibi/house/barrel-options.png", `${P}/tm-09-timney-trigger-hit.png`],
    kind: "barreled-actions",
    brand: "ARC · IBI · Timney",
    title: "Coup de Grâce + IBI Barrel + Timney Trigger",
    blurb: "American Rifle Company's Coup de Grâce, an IBI match barrel chambered and fitted to it, and a Timney trigger. Quoted as one barreled action.",
    image: `${P}/am-01-american-rifle-company-coup-de-grace.png`,
    parts: [part("American Rifle Company Coup de Grâce", RULE.cdg), part("IBI Precision Barrel", RULE.ibiSteel), part("Timney Trigger", RULE.timney)],
    groups: [actionGroup("arc", 0), ibiSteel(1), triggerGroup(2, false)],
    builder: { action: B.cdg, barrel: B.ibiSteel, trigger: B.timney },
  },
  {
    id: "hmb-ibi-diamond",
    thumbs: [`${P}/am-02-ibi-hmb-tactical.png`, "/images/ibi/house/barrel-options.png", `${P}/tm-03-triggertech-diamond.png`],
    kind: "barreled-actions",
    brand: "IBI · TriggerTech",
    title: "IBI HMB Tactical + IBI Precision Barrel + TriggerTech Diamond",
    blurb: "IBI's in-house HMB Tactical on a Remington 700 footprint, an IBI barrel fitted to it, and the zero-creep TriggerTech Diamond.",
    image: `${P}/am-02-ibi-hmb-tactical.png`,
    parts: [part("IBI HMB Tactical Bolt Action", RULE.hmbTactical), part("IBI Precision Barrel", RULE.ibiSteel), part("TriggerTech Diamond", RULE.diamond)],
    groups: [actionGroup("ibi", 0, [finish]), ibiSteel(1), triggerGroup(2, true)],
    builder: { action: B.hmb, barrel: B.ibiSteel, trigger: B.diamond },
  },
  {
    id: "a30-lothar-bix",
    thumbs: [`${P}/am-03-hst-bolt-action.png`, "/images/brand-photography/hst-mechanik/hst-lothar-walther-barrels-custom-nation.jpg", `${P}/tm-04-bix-n-andy-tacsport-pro.png`],
    kind: "barreled-actions",
    brand: "HST · Lothar Walther · Bix'n Andy",
    title: "HST A30 + Lothar Walther + Bix'n Andy",
    blurb: "German engineering end to end: the HST A30 short action with a Lothar Walther barrel, hand inspected, polished and fitted, and a Bix'n Andy trigger.",
    image: `${P}/am-03-hst-bolt-action.png`,
    parts: [part("HST A30 Bolt Action", RULE.hstA30), part("Lothar Walther Barrel", RULE.lothar), part("Bix'n Andy Trigger", RULE.bix)],
    groups: [actionGroup("hst", 0), otherBarrel(1), triggerGroup(2, false)],
    builder: { action: B.a30, barrel: B.lothar, trigger: B.bix },
  },
  {
    id: "zeus-ibi-diamond",
    thumbs: [`${P}/am-05-terminus-zeus.png`, "/images/ibi/house/barrel-options.png", `${P}/tm-03-triggertech-diamond.png`],
    kind: "barreled-actions",
    brand: "Terminus · IBI · TriggerTech",
    title: "Terminus Zeus + IBI Precision Barrel + TriggerTech Diamond",
    blurb: "The over-built Terminus Zeus 3-lug tactical action with an IBI barrel and the TriggerTech Diamond.",
    image: `${P}/am-05-terminus-zeus.png`,
    parts: [part("Terminus Zeus", RULE.zeus), part("IBI Precision Barrel", RULE.ibiSteel), part("TriggerTech Diamond", RULE.diamond)],
    groups: [actionGroup("terminus", 0), ibiSteel(1), triggerGroup(2, true)],
    builder: { action: B.zeus, barrel: B.ibiSteel, trigger: B.diamond },
  },
  // ── Actions ──
  {
    id: "ibi-hmb-tactical", kind: "actions", brand: "IBI Precision Systems", title: "IBI HMB Tactical",
    blurb: "Remington 700 footprint with a robust thick tang. Machined in-house with wire-EDM'd raceways for ultra-smooth cycling.",
    image: `${P}/am-02-ibi-hmb-tactical.png`, parts: [part("IBI HMB Tactical", RULE.hmbTactical)], href: "/brands/international-barrels#hmb-tactical",
    groups: [actionGroup("ibi", 0, [finish])], builder: { action: B.hmb },
  },
  {
    id: "ibi-deuce", kind: "actions", brand: "IBI Precision Systems", title: "IBI Deuce 2.0",
    blurb: "The full-size 22LR action, Remington 700 compatible, with a three-lug 60-degree bolt and AICS-pattern rimfire magazines.",
    image: "/images/ibi/deuce-2-0-nitride.png", parts: [part("IBI Deuce 2.0", RULE.deuce)], href: "/brands/international-barrels#deuce-2-0",
    groups: [{ title: "Options", part: 0, fields: [finish, f("actionHand", "Hand", HAND)] }],
  },
  {
    id: "arc-cdg", kind: "actions", brand: "American Rifle Company", title: "Coup de Grâce",
    blurb: "ARC's flagship bolt action, short or long, with the bolt face and hand you need.",
    image: `${P}/am-01-american-rifle-company-coup-de-grace.png`, parts: [part("ARC Coup de Grâce", RULE.cdg)], href: "/brands/american-rifle-company",
    groups: [actionGroup("arc", 0)], builder: { action: B.cdg },
  },
  {
    id: "hst-a30", kind: "actions", brand: "HST Mechanik", title: "HST A30",
    blurb: "Remington 700-footprint short action: 60° throw, 880 grams, integral lug and a 20 MOA rail. Machined in Germany from the solid.",
    image: `${P}/am-03-hst-bolt-action.png`, parts: [part("HST A30", RULE.hstA30)], href: "/brands/hst-mechanik",
    groups: [actionGroup("hst", 0)], builder: { action: B.a30 },
  },
  {
    id: "hst-a30s", kind: "actions", brand: "HST Mechanik", title: "HST A30S",
    blurb: "The A30 with the gold bolt: DLC or TiN coated, lock time 1.6 ms, AICS magazines.",
    image: `${P}/am-04-hst-bolt-action.png`, parts: [part("HST A30S", RULE.hstA30s)], href: "/brands/hst-mechanik",
    groups: [actionGroup("hst", 0)], builder: { action: B.a30s },
  },
  {
    id: "terminus-zeus", kind: "actions", brand: "Terminus Actions", title: "Terminus Zeus",
    blurb: "3-lug tactical action with integral lug and 20 MOA rail, full DLC, Remington 700 footprint. Made in the USA by a veteran-owned company.",
    image: `${P}/am-05-terminus-zeus.png`, parts: [part("Terminus Zeus", RULE.zeus)],
    groups: [actionGroup("terminus", 0)], builder: { action: B.zeus },
  },
  {
    id: "terminus-apollo", kind: "actions", brand: "Terminus Actions", title: "Terminus Apollo",
    blurb: "The lighter 3-lug sibling of the Zeus, DLC-treated and made in the USA.",
    image: `${P}/am-06-terminus-apollo.png`, parts: [part("Terminus Apollo", RULE.apollo)],
    groups: [actionGroup("terminus", 0)], builder: { action: B.apollo },
  },
  {
    id: "lone-peak-fuzion", kind: "actions", brand: "Lone Peak Arms", title: "Lone Peak Fuzion",
    blurb: "Integral recoil lug and Picatinny rail, 416R stainless or titanium, Remington 700 footprint. Made in Utah.",
    image: `${P}/am-07-lone-peak-arms-fuzion.png`, parts: [part("Lone Peak Fuzion", RULE.fuzion)],
    groups: [actionGroup("lone-peak", 0)], builder: { action: B.fuzion },
  },
  {
    id: "lone-peak-razor", kind: "actions", brand: "Lone Peak Arms", title: "Lone Peak Razor",
    blurb: "The original Utah action: integral recoil lug, hunting-leaning, 416R stainless or titanium.",
    image: `${P}/am-08-lone-peak-arms-razor.png`, parts: [part("Lone Peak Razor", RULE.razor)],
    groups: [actionGroup("lone-peak", 0)], builder: { action: B.razor },
  },
  // ── Barrels ──
  {
    id: "ibi-centrefire-steel", kind: "barrels", brand: "IBI Precision Systems", title: "IBI Centrefire Stainless",
    blurb: "German 416R stainless, double stress relieved, honed to within 0.0001″ and hand lapped. 5R rifling as standard, lengths up to 32″.",
    image: "/images/ibi/house/barrel-options.png", parts: [part("IBI Centrefire Stainless Prefit", RULE.ibiSteel)], href: "/brands/international-barrels#barrels",
    groups: [{ ...ibiSteel(0, true), title: "Options" }], builder: { barrel: B.ibiSteel },
  },
  {
    id: "ibi-centrefire-carbon", kind: "barrels", brand: "IBI Precision Systems", title: "IBI Centrefire Carbon",
    blurb: "IBI carbon fiber barrels in the Alpine and Hunter contours: the same match-grade core, a fraction of the weight.",
    image: "/images/ibi/house/tile-barrels.png", parts: [part("IBI Centrefire Carbon Prefit", RULE.ibiCarbon)], href: "/brands/international-barrels#barrels",
    groups: [ibiCarbon], builder: { barrel: B.ibiCarbon },
  },
  {
    id: "ibi-rimfire", kind: "barrels", brand: "IBI Precision Systems", title: "IBI Rimfire 22LR",
    blurb: "22LR prefits and drop-ins for the rimfire rifles and actions you already shoot.",
    image: "/images/ibi/ibi-rimfire-prefit.png", parts: [part("IBI Rimfire 22LR Barrel", RULE.ibiRimfire)], href: "/brands/international-barrels#barrels",
    groups: [ibiRimfire],
  },
  {
    id: "lothar-walther", kind: "barrels", brand: "Lothar Walther", title: "Lothar Walther",
    blurb: "Button-rifled barrels from the house Lothar Walther founded in 1925, still the preferred choice for shooters across Europe.",
    image: "/images/brand-photography/hst-mechanik/hst-lothar-walther-barrels-custom-nation.jpg", parts: [part("Lothar Walther Barrel", RULE.lothar)],
    groups: [otherBarrel(0, true)], builder: { barrel: B.lothar },
  },
  {
    id: "proof-research", kind: "barrels", brand: "Proof Research", title: "Proof Research",
    blurb: "From Columbia Falls, Montana: a 416R stainless core wrapped in aerospace carbon, and a steel line beside it.",
    image: null, parts: [part("Proof Research Barrel", RULE.proof)],
    groups: [otherBarrel(0, true)],
  },
  // ── Specials: barreled actions (Jonathan, 12 Oct 2026). Trigger: TriggerTech or Timney. ──
  {
    id: "special-cdg-lothar",
    thumbs: [`${P}/am-01-american-rifle-company-coup-de-grace.png`, "/images/brand-photography/hst-mechanik/hst-lothar-walther-barrels-custom-nation.jpg", [`${P}/tm-03-triggertech-diamond.png`, `${P}/tm-09-timney-trigger-hit.png`]], kind: "specials", brand: "ARC · Lothar Walther", title: "Coup de Grâce + Lothar Walther",
    blurb: "The Coup de Grâce with a Lothar Walther barrel. Add a TriggerTech or Timney trigger.",
    image: `${P}/am-01-american-rifle-company-coup-de-grace.png`, parts: [part("American Rifle Company Coup de Grâce", RULE.cdg), part("Lothar Walther Barrel", RULE.lothar)],
    groups: [actionGroup("arc", 0), otherBarrel(1), specialTrigger], builder: { action: B.cdg, barrel: B.lothar },
  },
  {
    id: "special-hmb-ibi",
    thumbs: [`${P}/am-02-ibi-hmb-tactical.png`, "/images/ibi/house/barrel-options.png", [`${P}/tm-03-triggertech-diamond.png`, `${P}/tm-09-timney-trigger-hit.png`]], kind: "specials", brand: "IBI Precision Systems", title: "IBI HMB Tactical + IBI Precision Barrel",
    blurb: "IBI's HMB Tactical with an IBI barrel fitted to it. Add a TriggerTech or Timney trigger.",
    image: `${P}/am-02-ibi-hmb-tactical.png`, parts: [part("IBI HMB Tactical Bolt Action", RULE.hmbTactical), part("IBI Precision Barrel", RULE.ibiSteel)],
    groups: [actionGroup("ibi", 0, [finish]), ibiSteel(1), specialTrigger], builder: { action: B.hmb, barrel: B.ibiSteel },
  },
  {
    id: "special-hst-lothar",
    thumbs: [`${P}/am-03-hst-bolt-action.png`, "/images/brand-photography/hst-mechanik/hst-lothar-walther-barrels-custom-nation.jpg", [`${P}/tm-03-triggertech-diamond.png`, `${P}/tm-09-timney-trigger-hit.png`]], kind: "specials", brand: "HST · Lothar Walther", title: "HST + Lothar Walther",
    blurb: "An HST A30 or A30S with the barrel HST recommends: Lothar Walther. Add a TriggerTech or Timney trigger.",
    image: `${P}/am-03-hst-bolt-action.png`, parts: [part("HST A30 / A30S Bolt Action", RULE.hstA30), part("Lothar Walther Barrel", RULE.lothar)],
    groups: [{ ...actionGroup("hst", 0), fields: [f("hstModel", "Action", ["HST A30", "HST A30S"]), ...actionGroup("hst", 0).fields] }, otherBarrel(1), specialTrigger],
    builder: { action: B.a30, barrel: B.lothar },
  },
  {
    id: "special-zeus-proof-ss",
    thumbs: [`${P}/am-05-terminus-zeus.png`, null, [`${P}/tm-03-triggertech-diamond.png`, `${P}/tm-09-timney-trigger-hit.png`]], kind: "specials", brand: "Terminus · Proof Research", title: "Terminus Zeus + Proof Research SS",
    blurb: "The Terminus Zeus with a Proof Research stainless barrel. Add a TriggerTech or Timney trigger.",
    image: `${P}/am-05-terminus-zeus.png`, parts: [part("Terminus Zeus", RULE.zeus), part("Proof Research Stainless Barrel", RULE.proofSteel)],
    groups: [actionGroup("terminus", 0), otherBarrel(1), specialTrigger],
  },
  {
    id: "special-zeus-proof-pxt",
    thumbs: [`${P}/am-05-terminus-zeus.png`, null, [`${P}/tm-03-triggertech-diamond.png`, `${P}/tm-09-timney-trigger-hit.png`]], kind: "specials", brand: "Terminus · Proof Research", title: "Terminus Zeus + Proof Research PXT",
    blurb: "The Terminus Zeus with a Proof Research PXT carbon barrel. Add a TriggerTech or Timney trigger.",
    image: `${P}/am-05-terminus-zeus.png`, parts: [part("Terminus Zeus", RULE.zeus), part("Proof Research PXT Carbon Barrel", RULE.proofPxt)],
    groups: [actionGroup("terminus", 0), otherBarrel(1), specialTrigger],
  },
  // ── Full rifle builds on the Specials page (Jonathan, 13 Oct 2026): one quote form under each build photo. ──
  {
    id: "build-arc", kind: "builds", brand: "ARC · Lothar Walther · Timney", title: "ARC full build",
    blurb: "The build in the photo: ARC Xylo chassis and Coup de Grâce action, a Lothar Walther barrel with the ARC muzzle brake, and a Timney HIT trigger. Quoted as one rifle.",
    image: null, parts: [part("ARC Xylo Chassis", RULE.xylo), part("ARC Coup de Grâce", RULE.cdg), part("Lothar Walther Barrel", RULE.lothar), part("ARC Muzzle Brake", RULE.arcBrake), part("Timney HIT Trigger", RULE.timneyHit)],
    groups: [xyloChassis, actionGroup("arc", 1), otherBarrel(2)],
    builder: { stock: B.xylo, action: B.cdg, barrel: B.lothar, trigger: B.timneyHit },
  },
  {
    id: "build-grayboe", kind: "builds", brand: "Grayboe · IBI · Timney · MFT", title: "Grayboe full build",
    blurb: "A Grayboe stock in the colour you choose, an IBI HMB Tactical action with an IBI Precision barrel, a Timney trigger and an MFT rifle bag. Quoted as one rifle.",
    image: null, parts: [part("Grayboe Stock", RULE.grayboe), part("IBI HMB Tactical", RULE.hmbTactical), part("IBI Precision Barrel", RULE.ibiSteel), part("Timney Trigger", RULE.timney), part("MFT Rifle Bag", RULE.mftBag)],
    groups: [grayboeStock, actionGroup("ibi", 1, [finish]), ibiSteel(2), { title: "Trigger", part: 3, fields: [f("timneyModel", "Timney", ["Timney HIT", "Timney Calvin Elite"])] }],
    builder: { stock: B.grayboe, action: B.hmb, barrel: B.ibiSteel, trigger: B.timney },
  },
  {
    id: "build-mdt-hnt26", kind: "builds", brand: "MDT · Lone Peak · IBI · TriggerTech", title: "MDT HNT26 full build",
    blurb: "The HNT26 chassis in the photo with a Lone Peak Fuzion action, an IBI Precision barrel and IBI muzzle brake, and a TriggerTech Diamond trigger. Quoted as one rifle.",
    image: null, parts: [part("MDT HNT26 Chassis", RULE.mdtHnt26), part("Lone Peak Arms Fuzion", RULE.fuzion), part("IBI Precision Barrel", RULE.ibiSteel), part("IBI Muzzle Brake", RULE.ibiBrake), part("TriggerTech Diamond", RULE.diamond)],
    groups: [mdtChassis("hnt26"), actionGroup("lone-peak", 1), ibiSteel(2), triggerGroup(4, true)],
    builder: { stock: B.mdtHnt26, action: B.fuzion, barrel: B.ibiSteel, trigger: B.diamond },
  },
  {
    id: "build-mdt-acc-elite", kind: "builds", brand: "MDT · Lone Peak · IBI · TriggerTech", title: "MDT ACC Elite full build",
    blurb: "The ACC Elite chassis in the photo with a Lone Peak Fuzion action, an IBI Precision barrel and IBI muzzle brake, and a TriggerTech Diamond trigger. Quoted as one rifle.",
    image: null, parts: [part("MDT ACC Elite Chassis", RULE.mdtElite), part("Lone Peak Arms Fuzion", RULE.fuzion), part("IBI Precision Barrel", RULE.ibiSteel), part("IBI Muzzle Brake", RULE.ibiBrake), part("TriggerTech Diamond", RULE.diamond)],
    groups: [mdtChassis("elite"), actionGroup("lone-peak", 1), ibiSteel(2), triggerGroup(4, true)],
    builder: { stock: B.mdtElite, action: B.fuzion, barrel: B.ibiSteel, trigger: B.diamond },
  },
  {
    id: "build-mdt-acc-premier", kind: "builds", brand: "MDT · Lone Peak · IBI · TriggerTech", title: "MDT ACC Premier full build",
    blurb: "The ACC Premier Gen 2 chassis in the photo with a Lone Peak Fuzion action, an IBI Precision barrel and IBI muzzle brake, and a TriggerTech Diamond trigger. Quoted as one rifle.",
    image: null, parts: [part("MDT ACC Premier Gen 2 Chassis", RULE.mdtPremier), part("Lone Peak Arms Fuzion", RULE.fuzion), part("IBI Precision Barrel", RULE.ibiSteel), part("IBI Muzzle Brake", RULE.ibiBrake), part("TriggerTech Diamond", RULE.diamond)],
    groups: [mdtChassis("premier-gen-2"), actionGroup("lone-peak", 1), ibiSteel(2), triggerGroup(4, true)],
    builder: { stock: B.mdtPremier, action: B.fuzion, barrel: B.ibiSteel, trigger: B.diamond },
  },
];

export const GO_CUSTOM_PAGES: Record<GoCustomKind, { title: string; heading: string; intro: string; href: string }> = {
  "barreled-actions": {
    title: "Barreled Actions",
    heading: "BARRELED ACTIONS",
    intro: "Action, barrel and trigger, matched and quoted as one. Choose a combination and we price it with the calibre, contour and length you want.",
    href: "/go-custom/barreled-actions",
  },
  actions: {
    title: "Actions",
    heading: "ACTIONS",
    intro: "The heart of a precision rifle. Every action here is quoted with the length, hand and bolt face you need.",
    href: "/go-custom/actions",
  },
  specials: {
    title: "Barreled Action Specials",
    heading: "BARRELED ACTION SPECIALS",
    intro: "Barreled actions on special. Choose your options, add a TriggerTech or Timney trigger, and request a quote.",
    href: "/specials",
  },
  builds: {
    title: "Full Rifle Builds",
    heading: "FULL RIFLE BUILDS",
    intro: "Complete rifles built around our partner chassis and stocks.",
    href: "/specials",
  },
  barrels: {
    title: "Barrels",
    heading: "BARRELS",
    intro: "Match-grade barrels for the rifle you shoot. Tell us your calibre, contour, length and muzzle and we quote it.",
    href: "/go-custom/barrels",
  },
};

export function cardsFor(kind: GoCustomKind) {
  return GO_CUSTOM_CARDS.filter((card) => card.kind === kind);
}

export type PricedProduct = { name: string; list_price: number };

const has = (name: string, term: string) => name.toLowerCase().includes(term.toLowerCase());

/** Lowest price among products matching a rule; null when none. */
export function lowestPrice(rule: PriceRule, products: readonly PricedProduct[]): number | null {
  const prices = products
    .filter((p) => p.list_price > 0 && rule.terms.every((t) => has(p.name, t)) && !(rule.exclude || []).some((t) => has(p.name, t)))
    .map((p) => p.list_price);
  return prices.length ? Math.min(...prices) : null;
}

/** "From" price for a card in whole rand, or null for "Price on request". */
export function cardFromPrice(card: GoCustomCard, productsFor: (rule: PriceRule) => readonly PricedProduct[]): number | null {
  let total = 0;
  for (const p of card.parts) {
    const price = lowestPrice(p.rule, productsFor(p.rule));
    if (price === null) return null;
    total += price;
  }
  return Math.round(total);
}

export function formatRand(value: number) {
  return `R ${Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")}`;
}

export type Selections = Record<string, string>;

const SPECIAL_TRIGGER_IDS: Record<string, Partial<RifleBuild>> = {
  "TriggerTech Diamond": { triggerBrand: "triggertech", triggerModel: "diamond" },
  "TriggerTech Special": { triggerBrand: "triggertech", triggerModel: "special" },
  "Timney Calvin Elite": { triggerBrand: "timney", triggerModel: "calvin-elite" },
  "Timney HIT": { triggerBrand: "timney", triggerModel: "hit" },
};

const BUILD_STOCK_MODELS = { grayboe: GRAYBOE_MODELS, mdt: MDT_MODELS } as const;

/** Full builds: stock family/model from the card, model + colour ids from the client's choices; extras go to accessories. */
function buildStock(card: GoCustomCard, value: (key: string) => string): Partial<RifleBuild> {
  const stock = card.builder?.stock || {};
  const models = BUILD_STOCK_MODELS[stock.stockFamily as keyof typeof BUILD_STOCK_MODELS] as readonly { id: string; name: string; colours?: { id: string; name: string }[] }[] | undefined;
  const model = models?.find((m) => (value("stockModel") ? m.name === value("stockModel") : m.id === stock.stockModel));
  const colour = model?.colours?.find((c) => c.name === value("stockColour"))?.id;
  const extras = card.parts.filter((_, i) => !card.groups.some((g) => g.part === i) && !/trigger/i.test(card.parts[i].label)).map((p) => p.label);
  return {
    ...stock,
    ...(model ? { stockModel: model.id } : {}),
    ...(colour ? { stockColour: colour } : {}),
    ...(extras.length ? { accessoryOther: extras.join(", ") } : {}),
  };
}

/** Fields the client still has to choose (typed fields included). */
export function missingChoices(card: GoCustomCard, sel: Selections): string[] {
  return card.groups.flatMap((g) => g.fields).filter((field) => !String(sel[field.key] || "").trim()).map((field) => field.label);
}

const STEP: Record<OptionGroup["title"], string> = { Stock: "stock", Action: "action", Barrel: "barrel", Trigger: "trigger", Options: "" };

/**
 * The /api/quote body for a card. Lines carry every choice as "Label: value" (staff email, portal);
 * `build` is sent only when every part maps to the rifle builder, so Send to Odoo can pick each product.
 */
export function cardQuoteRequest(card: GoCustomCard, sel: Selections, note = "") {
  const value = (key: string) => String(sel[key] || "").trim();
  const lines = card.groups.map((group) => {
    const p = group.part !== undefined ? card.parts[group.part] : undefined;
    const label =
      group.title === "Trigger" && !p
        ? value("specialTrigger") || "Trigger"
        : group.title === "Trigger" && value("timneyModel")
          ? `${value("timneyModel")} Trigger`
          : group.title === "Stock" && value("stockModel")
            ? `Grayboe ${value("stockModel")} Stock`
        : group.title === "Action" && value("hstModel")
          ? `${value("hstModel")} Bolt Action`
          : p?.label || card.title;
    const stepKey = STEP[group.title] || (card.kind === "actions" ? "action" : card.kind === "barrels" ? "barrel" : "");
    const opts = group.fields.filter((field) => !["specialTrigger", "hstModel", "timneyModel", "stockModel"].includes(field.key))
      .map((field) => `${field.label}: ${value(field.key)}`).filter((text) => !text.endsWith(": "));
    return { ...(stepKey ? { stepKey } : {}), name: [label, ...opts].join(" · "), qty: 1 };
  });

  if (card.kind === "builds") {
    card.parts.forEach((p, i) => {
      if (!card.groups.some((g) => g.part === i)) lines.push({ ...(i === 4 && /trigger/i.test(p.label) ? { stepKey: "trigger" } : {}), name: p.label, qty: 1 });
    });
  }

  let build: Partial<RifleBuild> | undefined;
  const special = card.kind === "specials" ? SPECIAL_TRIGGER_IDS[value("specialTrigger")] : undefined;
  const hasTrigger = card.groups.some((g) => g.title === "Trigger");
  const covered =
    card.kind === "builds"
      ? Boolean(card.builder?.action && card.builder?.barrel)
      : card.builder &&
    card.parts.every((_, i) => {
      const group = card.groups.find((g) => g.part === i);
      const step = group ? STEP[group.title] || (card.kind === "actions" ? "action" : "barrel") : "";
      return step && card.builder?.[step as "action" | "barrel" | "trigger"];
    }) &&
    (!hasTrigger || card.builder.trigger || special);
  if (covered && card.builder) {
    const stage = value("triggerStage");
    const shoe = value("triggerShoe");
    const notes = [value("twist") && `Twist ${value("twist")}`, value("fitType"), value("rifle") && `for ${value("rifle")}`].filter(Boolean).join(", ");
    build = {
      ...(card.kind === "builds" ? buildStock(card, value) : {}),
      ...card.builder.action,
      ...card.builder.barrel,
      ...(special || card.builder.trigger),
      ...(value("timneyModel") ? { triggerModel: value("timneyModel") === "Timney HIT" ? "hit" : "calvin-elite" } : {}),
      ...(value("hstModel") === "HST A30S" ? { actionModel: "bolt-b" } : {}),
      ...(value("actionLength") ? { actionLength: value("actionLength") } : {}),
      ...(value("actionHand") ? { actionHand: value("actionHand") } : {}),
      ...(value("actionBoltFace") ? { actionBoltFace: value("actionBoltFace") } : {}),
      ...(value("barrelCalibre") ? { barrelCalibre: value("barrelCalibre") } : {}),
      ...(value("barrelContour") ? { barrelContour: value("barrelContour") } : {}),
      ...(value("barrelLength") ? { barrelLength: value("barrelLength") } : {}),
      ...(value("barrelThread") ? { barrelThread: value("barrelThread").replace(/ thread$/, "") } : {}),
      ...(value("barrelFluting") ? { barrelFluting: value("barrelFluting") } : {}),
      ...(notes ? { barrelNotes: notes } : {}),
      ...(stage ? { triggerStage: stage === "Two stage" ? ("two" as const) : ("single" as const) } : {}),
      ...(shoe ? { triggerLever: shoe === "Flat" ? "flat" : "round" } : {}),
    };
  }
  const stockChoice = card.kind === "builds" && value("stockColour") && !build?.stockColour ? `${card.parts[0]?.label} · ${card.groups.find((g) => g.title === "Stock")?.fields.find((x) => x.key === "stockColour")?.label}: ${value("stockColour")}` : "";
  const extras = [stockChoice, value("finish") && `Action finish: ${value("finish")}`, note.trim() && `Note: ${note.trim()}`].filter(Boolean);
  return {
    source: "go-custom",
    brandSlug: card.kind,
    specFamily: card.kind,
    lines,
    ...(build ? { build } : {}),
    message: [`${card.title}`, ...extras].join("\n"),
    acceptTerms: true,
    website: "",
  };
}
