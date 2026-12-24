/** Changes staff make to a product's options. A name that changes, or an option that goes, is followed everywhere it is used. */
import { picksKey, sourcesOf, type StoreChoice, type StoreMenu, type StoreOnly, type StoreOptions } from "./store-choices.ts";

function mapRule(only: StoreOnly, menu: string, change: (names: string[]) => string[]): StoreOnly {
  if (!only[menu]) return only;
  const { [menu]: names, ...rest } = only;
  const kept = change(names);
  return kept.length ? { ...rest, [menu]: kept } : rest;
}
const mapRules = (menus: StoreMenu[], id: string, change: (names: string[]) => string[]) =>
  menus.map((menu) => ({ ...menu, only: mapRule(menu.only, id, change), choices: menu.choices.map((choice) => ({ ...choice, only: mapRule(choice.only, id, change) })) }));

export function newMenu(menus: readonly StoreMenu[]): StoreMenu {
  let at = menus.length + 1;
  while (menus.some((menu) => menu.id === `choice-${at}`)) at += 1;
  return { id: `choice-${at}`, group: "", name: "", kind: "menu", required: true, hint: "", only: {}, choices: [] };
}
export const changeMenu = (options: StoreOptions, id: string, change: Partial<StoreMenu>): StoreOptions => ({ ...options, menus: options.menus.map((menu) => (menu.id === id ? { ...menu, ...change } : menu)) });

export function removeMenu(options: StoreOptions, id: string): StoreOptions {
  const seen = new Set<string>();
  const versions = options.versions
    .map((version) => ({ ...version, picks: Object.fromEntries(Object.entries(version.picks).filter(([menu]) => menu !== id)) }))
    .filter(({ picks }) => {
      const key = picksKey(picks);
      if (!Object.keys(picks).length || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  return { ...options, menus: mapRules(options.menus.filter((menu) => menu.id !== id), id, () => []), versions };
}
export function renameOption(options: StoreOptions, id: string, from: string, to: string): StoreOptions {
  return {
    ...options,
    menus: mapRules(options.menus, id, (names) => names.map((name) => (name === from ? to : name))).map((menu) =>
      menu.id === id ? { ...menu, choices: menu.choices.map((choice) => (choice.name === from ? { ...choice, name: to } : choice)) } : menu,
    ),
    versions: options.versions.map((version) => (version.picks[id] === from ? { ...version, picks: { ...version.picks, [id]: to } } : version)),
  };
}
/** Whatever depended on this option alone is asked always again, rather than never. */
export function removeOption(options: StoreOptions, id: string, name: string): StoreOptions {
  return {
    ...options,
    menus: mapRules(options.menus, id, (names) => names.filter((item) => item !== name)).map((menu) => (menu.id === id ? { ...menu, choices: menu.choices.filter((choice) => choice.name !== name) } : menu)),
    versions: options.versions.filter((version) => version.picks[id] !== name),
  };
}
/** A choice can only depend on one above it. null: the move would break that. */
export function moveMenu(options: StoreOptions, at: number, by: -1 | 1): StoreOptions | null {
  const to = at + by;
  if (to < 0 || to >= options.menus.length) return null;
  const menus = [...options.menus];
  menus.splice(to, 0, ...menus.splice(at, 1));
  const place = new Map(menus.map((menu, index) => [menu.id, index]));
  return menus.every((menu, index) => sourcesOf(menu).every((id) => (place.get(id) ?? -1) < index)) ? { ...options, menus } : null;
}

/** What was typed as rand, in cents. null when it isn't an amount. */
export function randCents(text: string): number | null {
  const plain = text.replace(/[R+\s\u00a0]/g, "").replace(/,(?=\d{3}(\D|$))/g, "").replace(",", ".");
  if (!plain) return 0;
  return /^\d{1,7}(\.\d{1,2})?$/.test(plain) ? Math.round(Number(plain) * 100) : null;
}
/** One option on each line; what comes after a semicolon, tab or bar is what it adds in rand. */
export function pastedOptions(text: string, have: readonly StoreChoice[]): StoreChoice[] {
  const names = new Set(have.map((choice) => choice.name.toLowerCase()));
  const found: StoreChoice[] = [];
  for (const line of text.split(/\r?\n/)) {
    const [first, ...rest] = line.split(/[\t;|]/);
    const name = first.trim().replace(/\s+/g, " ").slice(0, 80);
    if (!name || names.has(name.toLowerCase())) continue;
    names.add(name.toLowerCase());
    found.push({ name, add_cents: randCents(rest.join("")) ?? 0, only: {} });
  }
  return found;
}
