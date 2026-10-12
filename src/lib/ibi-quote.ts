/**
 * IBI quote builder (Jonathan, 12 Oct 2026): first choose Barreled Action, Action or Barrel;
 * only the matching sections open. Barreled Action shows both. No prices are shown; the
 * request goes to /api/quote and staff price it.
 */
import { ACTION_BOLT_FACE, ACTION_HAND, ACTION_LENGTH, IBI_THREADS, ibiChoiceLists } from "./rifle-builder.ts";

export type IbiProduct = "barreled-action" | "action" | "barrel";
export const IBI_PRODUCTS: { id: IbiProduct; title: string; text: string; image: string }[] = [
  { id: "barreled-action", title: "Barreled Action", text: "An IBI action with an IBI barrel fitted and chambered.", image: "/images/ibi/house/tile-barreled-actions.png" },
  { id: "action", title: "Action", text: "An IBI action on its own.", image: "/images/ibi/house/tile-actions.png" },
  { id: "barrel", title: "Barrel", text: "An IBI barrel, prefit or drop in, for your rifle.", image: "/images/ibi/house/tile-barrels.png" },
];

export const IBI_ACTIONS = [
  { id: "hmb-tactical", name: "IBI HMB Tactical", rimfire: false, image: "/images/ibi/house/hmb-tactical-c.png" },
  { id: "deuce-2-0", name: "Deuce 2.0 (22LR)", rimfire: true, image: "/images/ibi/deuce-2-0-nitride.png" },
] as const;
export type IbiActionId = (typeof IBI_ACTIONS)[number]["id"];

export const IBI_ACTION_FINISH: Record<IbiActionId, string[]> = {
  "hmb-tactical": ["Satin", "Nitride", "Satin Blast"],
  "deuce-2-0": ["Nitride", "Satin"],
};
export const IBI_ACTION_LENGTH = ACTION_LENGTH.ibi;
export const IBI_ACTION_HAND = ACTION_HAND;
export const IBI_BOLT_FACE = ACTION_BOLT_FACE.ibi;

/** Barrel-only fitment. Centrefire brands from the IBI page strip; rimfire from the IBI rimfire range. */
export const IBI_FIT_TYPES = ["Prefit", "Drop In"] as const;
export const IBI_CENTREFIRE_RIFLES = ["Tikka", "Sako", "Ruger", "Winchester", "Remington", "Bergara", "Remington 700 footprint action", "Savage Small Shank action"];
export const IBI_RIMFIRE_RIFLES = ["CZ 455/457", "Tikka T1X", "Ruger 10/22", "Ruger RPR", "Deuce 2.0", "RimX"];
export const IBI_TWISTS = ["Let IBI recommend", "1:7", "1:7.5", "1:8", "1:8.5", "1:9", "1:10", "1:11", "1:12", "1:16"];
export const IBI_RIFLING = ["5R (standard)", "Other rifling: tell us in the note"];

export type IbiQuoteState = {
  product: IbiProduct | "";
  action: IbiActionId | "";
  actionLength: string;
  actionHand: string;
  boltFace: string;
  finish: string;
  barrelKind: "centrefire" | "rimfire";
  fitType: string;
  rifle: string;
  material: "stainless" | "carbon";
  calibre: string;
  contour: string;
  length: string;
  twist: string;
  thread: string;
  fluting: string;
  rifling: string;
  note: string;
};

export const IBI_EMPTY: IbiQuoteState = {
  product: "",
  action: "",
  actionLength: "",
  actionHand: "",
  boltFace: "",
  finish: "",
  barrelKind: "centrefire",
  fitType: "",
  rifle: "",
  material: "stainless",
  calibre: "",
  contour: "",
  length: "",
  twist: IBI_TWISTS[0],
  thread: "",
  fluting: "",
  rifling: IBI_RIFLING[0],
  note: "",
};

export const needsAction = (s: IbiQuoteState) => s.product === "action" || s.product === "barreled-action";
export const needsBarrel = (s: IbiQuoteState) => s.product === "barrel" || s.product === "barreled-action";
const actionOf = (s: IbiQuoteState) => IBI_ACTIONS.find((a) => a.id === s.action);

/** Rimfire if the chosen action is the Deuce, or the barrel-only buyer picked rimfire. */
export function isRimfire(s: IbiQuoteState) {
  if (s.product === "barreled-action") return Boolean(actionOf(s)?.rimfire);
  return s.product === "barrel" && s.barrelKind === "rimfire";
}

/** The lists the barrel section offers for the current choices. */
export function barrelLists(s: IbiQuoteState) {
  const rimfire = isRimfire(s);
  const lists = ibiChoiceLists(rimfire ? "stainless" : s.material);
  return {
    materials: rimfire ? (["stainless"] as const) : (["stainless", "carbon"] as const),
    calibres: rimfire ? ["22 LR"] : lists.calibres.filter((c) => c !== "22 LR"),
    contours: lists.contours,
    lengths: lists.lengths,
    threads: rimfire ? ["1/2-28", "11° target crown (no thread)"] : IBI_THREADS,
    fluting: lists.fluting,
    rifles: rimfire ? IBI_RIMFIRE_RIFLES : IBI_CENTREFIRE_RIFLES,
  };
}

/** Fields still to choose, in page order. Empty means the request can be sent. */
export function missingFields(s: IbiQuoteState): string[] {
  const missing: string[] = [];
  if (!s.product) return ["What you want quoted"];
  if (needsAction(s)) {
    if (!s.action) missing.push("Action");
    if (s.action === "hmb-tactical") {
      if (!s.actionLength) missing.push("Action length");
      if (!s.actionHand) missing.push("Hand");
      if (!s.boltFace) missing.push("Bolt face");
    }
    if (s.action && !s.finish) missing.push("Finish");
  }
  if (needsBarrel(s)) {
    if (s.product === "barrel") {
      if (!s.fitType) missing.push("Prefit or drop in");
      if (!s.rifle) missing.push("Rifle or action");
    }
    if (!s.calibre) missing.push("Calibre");
    if (!s.contour) missing.push("Contour");
    if (!s.length) missing.push("Length");
    if (!s.thread) missing.push("Muzzle");
    if (!s.fluting) missing.push("Fluting");
  }
  return missing;
}

/** The request as staff will read it in Operations and Odoo. */
export function ibiQuoteRequest(s: IbiQuoteState) {
  const product = IBI_PRODUCTS.find((p) => p.id === s.product);
  const action = actionOf(s);
  const rows: string[] = [`IBI ${product?.title ?? ""}`];
  if (needsAction(s) && action) {
    rows.push(
      "",
      "ACTION",
      `Model: ${action.name}`,
      ...(s.action === "hmb-tactical" ? [`Length: ${s.actionLength}`, `Hand: ${s.actionHand}`, `Bolt face: ${s.boltFace}`] : []),
      `Finish: ${s.finish}`,
    );
  }
  if (needsBarrel(s)) {
    const rimfire = isRimfire(s);
    rows.push(
      "",
      "BARREL",
      `Type: ${rimfire ? "Rimfire" : "Centrefire"}`,
      ...(s.product === "barrel" ? [`Fit: ${s.fitType} for ${s.rifle}`] : [`Fit: chambered and fitted to the ${action?.name ?? "action"}`]),
      `Material: ${rimfire || s.material === "stainless" ? "Stainless steel (German 416R)" : "Carbon fiber"}`,
      `Calibre: ${s.calibre}`,
      `Contour: ${s.contour}`,
      `Length: ${s.length}`,
      `Twist: ${s.twist}`,
      `Rifling: ${s.rifling}`,
      `Muzzle: ${s.thread}`,
      `Fluting: ${s.fluting}`,
    );
  }
  if (s.note.trim()) rows.push("", `Note: ${s.note.trim()}`);
  const name = [
    `IBI ${product?.title ?? ""}`,
    needsAction(s) && action ? action.name.replace(/^IBI /, "") : "",
    needsBarrel(s) ? s.calibre : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return {
    source: "ibi-quote-builder",
    brandSlug: "international-barrels",
    specFamily: "international-barrels",
    lines: [{ name: name.slice(0, 160), qty: 1 }],
    message: rows.join("\n").slice(0, 3000),
    acceptTerms: true,
    website: "",
  };
}
