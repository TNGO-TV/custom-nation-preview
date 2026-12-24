/**
 * What a client chooses on a store product, and what stands beside it. No database and no network:
 * the product page, Operations → Store and the server (server/store-api.ts) all use these same rules,
 * and the server checks every cart line and order against them again.
 *
 * Some menus can decide which stocked product is sold (a chassis per colour): each such combination is a
 * version, sold with that product's own price, stock and photos.
 */
export type StoreOnly = Record<string, string[]>;
export type StoreChoice = { name: string; add_cents: number; only: StoreOnly };
export type StoreMenu = {
  id: string;
  /** Heading above it on the page, such as Action or Barrel. */
  group: string;
  name: string;
  kind: "menu" | "text";
  required: boolean;
  hint: string;
  /** Asked only after one of these earlier choices. */
  only: StoreOnly;
  choices: StoreChoice[];
};
export type StorePicks = Record<string, string>;
export type StoreVersion = { picks: StorePicks; productId: string; sku?: string; priceCents?: number | null; images?: { src: string; alt: string }[]; available?: boolean };
export type StoreOptions = { menus: StoreMenu[]; versions: StoreVersion[]; heading: string; extras: string[] };
export const NO_OPTIONS: StoreOptions = { menus: [], versions: [], heading: "", extras: [] };
export const DEFAULT_EXTRAS_HEADING = "Goes well with this";
export const OPTION_LIMITS = { menus: 24, choices: 80, versions: 500, extras: 12, answer: 80, name: 60, hint: 160, heading: 80, steps: 20_000 } as const;

const fits = (only: StoreOnly, picks: StorePicks) => Object.entries(only).every(([menu, names]) => names.includes(picks[menu]));
export const openChoices = (menu: StoreMenu, picks: StorePicks) => menu.choices.filter((choice) => fits(choice.only, picks));
/** A menu with nothing left to choose from is not asked. */
export const asked = (menu: StoreMenu, picks: StorePicks) => fits(menu.only, picks) && (menu.kind === "text" || openChoices(menu, picks).length > 0);
export const sourcesOf = (menu: StoreMenu) => [...new Set([menu.only, ...menu.choices.map((choice) => choice.only)].flatMap((rule) => Object.keys(rule)))];

/** The earlier menu that has to be answered before this list can be read. A question that only comes up for some answers stays away until then. */
export const waitsFor = (menu: StoreMenu, menus: readonly StoreMenu[], picks: StorePicks) => (fits(menu.only, picks) ? opensAfter(menu, menus, picks) : null);
function opensAfter(menu: StoreMenu, menus: readonly StoreMenu[], picks: StorePicks): StoreMenu | null {
  if (asked(menu, picks)) return null;
  const needed = sourcesOf(menu);
  return menus.find((other) => needed.includes(other.id) && !picks[other.id] && (asked(other, picks) || opensAfter(other, menus, picks) !== null)) ?? null;
}

/** Keeps what still holds after a change, top to bottom. A list with one choice left has been chosen. */
export function settle(menus: readonly StoreMenu[], picks: StorePicks): StorePicks {
  const kept: StorePicks = {};
  for (const menu of menus) {
    if (!asked(menu, kept)) continue;
    const answer = picks[menu.id] ?? "";
    const open = openChoices(menu, kept);
    if (menu.kind === "text") {
      if (answer) kept[menu.id] = answer;
    } else if (open.some((choice) => choice.name === answer)) kept[menu.id] = answer;
    else if (menu.required && open.length === 1) kept[menu.id] = open[0].name;
  }
  return kept;
}

/** The menus still to be answered before this can be ordered. */
export const missing = (menus: readonly StoreMenu[], picks: StorePicks) =>
  menus.filter((menu) => menu.required && !picks[menu.id]?.trim() && (asked(menu, picks) || waitsFor(menu, menus, picks)?.required));
export const chosenList = (menus: readonly StoreMenu[], picks: StorePicks): [string, string][] =>
  menus.filter((menu) => picks[menu.id]?.trim()).map((menu) => [menu.name, picks[menu.id].trim()]);
export const cleanPicks = (picks: StorePicks): StorePicks =>
  Object.fromEntries(Object.entries(picks).map(([menu, answer]) => [menu, answer.trim()]).filter(([, answer]) => answer));

export const picksKey = (picks: StorePicks) => JSON.stringify(Object.entries(picks).sort(([one], [other]) => (one < other ? -1 : 1)));
/** One line in the cart: the same product with other choices is another line. */
export const lineKey = (productId: string, picks: StorePicks = {}) => (Object.keys(picks).length ? `${productId}${picksKey(picks)}` : productId);
/** One line of text for an order, an invoice or an email. */
export const described = (name: string, choices: readonly (readonly [string, string])[]) =>
  (choices.length ? `${name} (${choices.map(([menu, answer]) => `${menu}: ${answer}`).join("; ")})` : name).slice(0, 500);

/** The menus whose choices decide which product is sold. */
export const decidingMenus = (options: StoreOptions) => options.menus.filter((menu) => options.versions.some((version) => version.picks[menu.id])).map((menu) => menu.id);
export function versionFor(options: StoreOptions, picks: StorePicks): StoreVersion | null {
  const wanted = picksKey(Object.fromEntries(decidingMenus(options).filter((id) => picks[id]).map((id) => [id, picks[id]])));
  return options.versions.find((version) => picksKey(version.picks) === wanted) ?? null;
}

/** What was chosen, what it adds, and what is wrong with it. */
export function answerFor(menus: readonly StoreMenu[], picks: StorePicks): { choices: [string, string][]; addCents: number; problem: string } {
  const again = { choices: [], addCents: 0, problem: "The options for this product have changed. Open it and choose again." };
  const seen: StorePicks = {};
  const choices: [string, string][] = [];
  let addCents = 0;
  for (const menu of menus) {
    if (!asked(menu, seen)) continue;
    const answer = picks[menu.id]?.trim();
    if (!answer) {
      if (menu.required) return { choices: [], addCents: 0, problem: `${menu.kind === "menu" ? "Choose" : "Fill in"} ${menu.name} first.` };
      continue;
    }
    if (menu.kind === "menu") {
      const choice = openChoices(menu, seen).find((item) => item.name === answer);
      if (!choice) return again;
      addCents += choice.add_cents;
    } else if (answer.length > OPTION_LIMITS.answer) return again;
    seen[menu.id] = answer;
    choices.push([menu.name, answer]);
  }
  return Object.keys(picks).every((menu) => menu in seen) ? { choices, addCents, problem: "" } : again;
}

/** The least the choices add to the price with some of them made. null: that combination can't be chosen. */
export function leastAdd(menus: readonly StoreMenu[], fixed: StorePicks = {}): number | null {
  // What later menus still look at: two paths that agree on it are the same from here on.
  const later = menus.map((_, at) => new Set([...menus.slice(at).flatMap(sourcesOf), ...Object.keys(fixed)]));
  const known = new Map<string, number | null>();
  const walk = (at: number, picks: StorePicks): number | null => {
    if (at === menus.length) return Object.entries(fixed).every(([menu, answer]) => picks[menu] === answer) ? 0 : null;
    const key = `${at}${picksKey(Object.fromEntries(Object.entries(picks).filter(([menu]) => later[at].has(menu))))}`;
    if (known.has(key)) return known.get(key)!;
    if (known.size > OPTION_LIMITS.steps) return null;
    const menu = menus[at];
    const matters = at + 1 < menus.length ? later[at + 1].has(menu.id) : menu.id in fixed;
    let best: number | null = null;
    const offer = (rest: number | null, add = 0) => {
      if (rest !== null && (best === null || rest + add < best)) best = rest + add;
    };
    if (!asked(menu, picks) || menu.kind === "text") offer(walk(at + 1, picks));
    else {
      let open = openChoices(menu, picks).filter((choice) => !(menu.id in fixed) || fixed[menu.id] === choice.name);
      if (!matters) open = [...open].sort((one, other) => one.add_cents - other.add_cents).slice(0, 1);
      for (const choice of open) offer(walk(at + 1, { ...picks, [menu.id]: choice.name }), choice.add_cents);
      if (!menu.required && !(menu.id in fixed)) offer(walk(at + 1, picks));
    }
    known.set(key, best);
    return best;
  };
  return walk(0, {});
}

/** Says what a client could not work through, in words staff understand. "" when all is well. */
export function menusProblem(menus: readonly StoreMenu[]): string {
  const earlier = new Map<string, StoreMenu>();
  const names = new Set<string>();
  for (const menu of menus) {
    if (!menu.name) return "Give every choice a name.";
    if (earlier.has(menu.id) || names.has(menu.name.toLowerCase())) return `Two choices are called ${menu.name}. Give each its own name.`;
    if (menu.kind === "menu" && !menu.choices.length) return `Add at least one option to ${menu.name}.`;
    if (menu.kind === "text" && menu.choices.length) return `${menu.name} is typed in, so it has no options.`;
    if (new Set(menu.choices.map((choice) => choice.name.toLowerCase())).size < menu.choices.length) return `${menu.name} has the same option twice.`;
    for (const rule of [menu.only, ...menu.choices.map((choice) => choice.only)]) {
      for (const [id, wanted] of Object.entries(rule)) {
        const source = earlier.get(id);
        if (!source || source.kind !== "menu") return `${menu.name} depends on a choice that does not come before it.`;
        if (!wanted.length || !wanted.every((name) => source.choices.some((choice) => choice.name === name))) return `${menu.name} depends on an option that ${source.name} no longer has.`;
      }
    }
    earlier.set(menu.id, menu);
    names.add(menu.name.toLowerCase());
  }
  return "";
}

export type StoreStanding = {
  complete: boolean;
  version: StoreVersion | null;
  /** null: no fixed price, so the product is quoted. */
  priceCents: number | null;
  /** The price can still rise with what is chosen next. */
  from: boolean;
  /** This combination can't be ordered. */
  unavailable: boolean;
};
const agrees = (version: StoreVersion, picks: StorePicks, menus: readonly string[]) => menus.every((menu) => !picks[menu] || version.picks[menu] === picks[menu]);

/** The price and version for what is chosen so far. */
export function standingFor(product: { priceCents: number | null; options?: StoreOptions }, picks: StorePicks): StoreStanding {
  const options = product.options ?? NO_OPTIONS;
  const { menus, versions } = options;
  const complete = !missing(menus, picks).length;
  const add = menus.reduce((sum, menu) => sum + (openChoices(menu, picks).find((choice) => choice.name === picks[menu.id])?.add_cents ?? 0), 0);
  const decides = decidingMenus(options);
  if (!decides.length) return { complete, version: null, priceCents: product.priceCents === null ? null : product.priceCents + add, from: !complete && menus.some((menu) => menu.choices.some((choice) => choice.add_cents)), unavailable: false };
  const could = versions.filter((version) => agrees(version, picks, decides));
  const known = decides.every((id) => {
    const menu = menus.find((item) => item.id === id)!;
    return picks[id] || (!asked(menu, picks) && !opensAfter(menu, menus, picks));
  });
  const version = known ? versionFor(options, picks) : null;
  const prices = (version ? [version] : could).flatMap((item) => (typeof item.priceCents === "number" ? [item.priceCents + add] : []));
  return {
    complete,
    version,
    priceCents: product.priceCents === null ? null : prices.length ? Math.min(...prices) : product.priceCents + add,
    from: !(complete && version),
    unavailable: known ? !version || version.available === false : false,
  };
}
/** False for a choice no product stands behind right now, with what was chosen before it. */
export function canChoose(options: StoreOptions, menu: StoreMenu, name: string, picks: StorePicks): boolean {
  const decides = decidingMenus(options);
  if (!decides.includes(menu.id)) return true;
  const before = decides.slice(0, decides.indexOf(menu.id));
  return options.versions.some((version) => version.picks[menu.id] === name && version.available !== false && agrees(version, picks, before));
}
