/**
 * Ready-made spec menus for the store, made from the site's own choices: the Go Custom cards for what is asked,
 * and the rifle configurator for which calibres suit an action. Change a list there and it changes here.
 */
import { GO_CUSTOM_CARDS, type GoCustomCard, type OptionField } from "./go-custom-cards.ts";
import { boltFaceFamily, calibresForAction, IBI_CARBON_LENGTHS, IBI_CENTREFIRE_CALIBRES, LW_CONTOURS } from "./rifle-builder.ts";
import type { StoreChoice, StoreMenu } from "./store-choices.ts";

export type ReadyList = { id: string; group: "Actions" | "Barrels" | "Barreled actions" | "Full rifles"; name: string; menus: StoreMenu[] };

const GROUPS = { actions: "Actions", barrels: "Barrels", "barreled-actions": "Barreled actions", specials: "Barreled actions", builds: "Full rifles" } as const;
/** Choice for a calibre that isn't on the list; the client then types it. */
export const OTHER_CALIBRE = "Another calibre";
const FACE = "actionBoltFace";
const LENGTH = "actionLength";
/** Two menus of one product never share a name. */
const NAMES: Record<string, string> = { [LENGTH]: "Action length", stockColour: "Stock colour" };

const idOf = (key: string) => key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
const choice = (name: string, only: StoreChoice["only"] = {}): StoreChoice => ({ name, add_cents: 0, only });

/** The configurator's calibres, each only with the bolt faces and action lengths it suits. */
function calibres(card: GoCustomCard, fields: OptionField[]): StoreChoice[] {
  const faces = fields.find((field) => field.key === FACE)?.options ?? [];
  const lengths = fields.find((field) => field.key === LENGTH)?.options ?? [];
  const fixed = card.builder?.action?.actionLength ?? "";
  const list = IBI_CENTREFIRE_CALIBRES.flatMap((name) => {
    const suits = (actionBoltFace: string, actionLength: string) => calibresForAction([name], { actionBoltFace, actionLength }).length === 1;
    if (!faces.length) return [choice(name)];
    const face = faces.filter((option) => boltFaceFamily(option) === null || suits(option, "Long"));
    const short = suits("", "Short");
    if (!face.length || (fixed === "Short" && !short)) return [];
    return [choice(name, { [idOf(FACE)]: [...face], ...(lengths.length && !short ? { [idOf(LENGTH)]: ["Long"] } : {}) })];
  });
  // It goes with everything, but only once there is something to go with: the list waits for the choices above it.
  return [...list, choice(OTHER_CALIBRE, { ...(lengths.length ? { [idOf(LENGTH)]: [...lengths] } : {}), ...(faces.length ? { [idOf(FACE)]: [...faces] } : {}) })];
}

function menusFor(card: GoCustomCard): StoreMenu[] {
  const fields = card.groups.flatMap((group) => group.fields);
  return card.groups.flatMap((group) => {
    // A single product needs no heading above its specs.
    const heading = card.parts.length > 1 ? group.title : "";
    return group.fields.flatMap((field): StoreMenu[] => {
      const base = { id: idOf(field.key), group: heading, name: NAMES[field.key] ?? field.label, kind: "menu" as const, required: true, hint: "", only: {} };
      if (field.key === "barrelCalibre") {
        const typed: StoreMenu = { ...base, id: "calibre-typed", name: "Which calibre", kind: "text", only: { [base.id]: [OTHER_CALIBRE] }, choices: [] };
        return [{ ...base, choices: calibres(card, fields) }, typed];
      }
      if (field.optionsBy) {
        const source = field.optionsBy.field;
        const by = new Map<string, string[]>();
        for (const [model, options] of Object.entries(field.optionsBy.options)) for (const name of options) by.set(name, [...(by.get(name) ?? []), model]);
        return [{ ...base, choices: [...by].map(([name, models]) => choice(name, { [idOf(source)]: models })) }];
      }
      let options = field.options;
      if (field.key === "barrelContour" && !options && card.builder?.barrel?.barrelBrand === "lothar-walther") options = LW_CONTOURS;
      // Carbon prefits stop at 26".
      if (field.key === "barrelLength" && card.builder?.barrel?.barrelFamily === "carbon") options = IBI_CARBON_LENGTHS;
      return options ? [{ ...base, choices: options.map((name) => choice(name)) }] : [{ ...base, kind: "text", choices: [] }];
    });
  });
}

export const STORE_READY_LISTS: ReadyList[] = GO_CUSTOM_CARDS.map((card) => ({ id: card.id, group: GROUPS[card.kind], name: card.kind === "specials" ? `${card.title} (special)` : card.title, menus: menusFor(card) }));
