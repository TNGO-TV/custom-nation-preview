import { useEffect, useState } from "react";
import { formatStorePrice, searchStoreProducts, STORE_SHELVES, type StoreProduct } from "@/lib/store";
import { DEFAULT_EXTRAS_HEADING, OPTION_LIMITS, picksKey, sourcesOf, type StoreMenu, type StoreOnly, type StoreOptions, type StorePicks } from "@/lib/store-choices";
import { changeMenu, moveMenu, newMenu, pastedOptions, randCents, removeMenu, removeOption, renameOption } from "@/lib/store-options-edit";
import type { ReadyList } from "@/lib/store-ready";

const HEADINGS = ["Complete your build", "Complete your setup", DEFAULT_EXTRAS_HEADING, "You will also need"];
const SMALL = "button outline small";
type Props = { options: StoreOptions; onChange: (options: StoreOptions) => void };

/** Operations → Store, inside one product: what the client chooses, the products behind the choices, and what is offered with it. */
export function StoreOptionsEditor({ options, onChange, products, ownId, busy, onCopy }: Props & {
  products: StoreProduct[];
  ownId: string;
  busy: boolean;
  /** Copies what is saved to the other products on a shelf. Missing until the product is saved. */
  onCopy?: (what: "menus" | "extras", shelf: string, replace: boolean) => void;
}) {
  return (
    <>
      <Choices options={options} onChange={onChange} />
      {options.menus.some((menu) => menu.kind === "menu" && menu.choices.length) ? <Versions options={options} onChange={onChange} products={products} /> : null}
      <Extras options={options} onChange={onChange} products={products} ownId={ownId} />
      {options.menus.length || options.extras.length ? <CopyTo options={options} busy={busy} onCopy={onCopy} /> : null}
    </>
  );
}

const dependsOn = (menu: StoreMenu, menus: readonly StoreMenu[]) =>
  sourcesOf(menu)
    .map((id) => menus.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join(" and ");

function Choices({ options, onChange }: Props) {
  const [open, setOpen] = useState("");
  const [lists, setLists] = useState<ReadyList[]>([]);
  const [list, setList] = useState("");
  useEffect(() => {
    void import("@/lib/store-ready").then((module) => setLists(module.STORE_READY_LISTS));
  }, []);
  const chosen = lists.find((item) => item.id === list);
  return (
    <fieldset className="field full store-ops-fieldset">
      <legend>What the client chooses</legend>
      <span className="field-help">A client can’t order until every choice is made. The ready-made lists come from this site’s own Go Custom cards and rifle configurator.</span>
      <div className="store-ops-ready">
        <select aria-label="Ready-made list" value={list} onChange={(event) => setList(event.target.value)}>
          <option value="">Start from a ready-made list</option>
          {[...new Set(lists.map((item) => item.group))].map((group) => (
            <optgroup key={group} label={group}>
              {lists
                .filter((item) => item.group === group)
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <button
          className={SMALL}
          type="button"
          disabled={!chosen}
          onClick={() => {
            if (!chosen) return;
            onChange({ ...options, menus: structuredClone(chosen.menus), versions: [] });
            setList("");
            setOpen("");
          }}
        >
          {options.menus.length ? "Replace the choices below" : "Use this list"}
        </button>
      </div>
      {options.menus.map((menu, at) => {
        const needs = dependsOn(menu, options.menus);
        return (
          <div className="store-ops-choice" key={menu.id}>
            <div>
              <span className="row-primary">
                <strong>{menu.name || "New choice"}</strong>
                <small>{[menu.group, menu.kind === "text" ? "typed in by the client" : `${menu.choices.length} options`, menu.required ? "" : "optional", needs && `depends on ${needs}`].filter(Boolean).join(", ")}</small>
              </span>
              {([[-1, "up", "↑"], [1, "down", "↓"]] as const).map(([by, way, sign]) => {
                const moved = moveMenu(options, at, by);
                return (
                  <button key={way} className={SMALL} type="button" aria-label={`Move ${menu.name} ${way}`} disabled={!moved} onClick={() => moved && onChange(moved)}>
                    {sign}
                  </button>
                );
              })}
              <button className={SMALL} type="button" aria-expanded={open === menu.id} aria-label={`${open === menu.id ? "Close" : "Change"} ${menu.name}`} onClick={() => setOpen(open === menu.id ? "" : menu.id)}>
                {open === menu.id ? "Close" : "Change"}
              </button>
              <button className={SMALL} type="button" aria-label={`Remove ${menu.name}`} onClick={() => onChange(removeMenu(options, menu.id))}>
                Remove
              </button>
            </div>
            {open === menu.id ? <OneChoice menu={menu} options={options} onChange={onChange} /> : null}
          </div>
        );
      })}
      <button
        className={SMALL}
        type="button"
        disabled={options.menus.length >= OPTION_LIMITS.menus}
        onClick={() => {
          const menu = newMenu(options.menus);
          onChange({ ...options, menus: [...options.menus, menu] });
          setOpen(menu.id);
        }}
      >
        Add a choice
      </button>
    </fieldset>
  );
}

/** Keeps what is typed to itself until the field is left, because other choices can depend on the name. */
function Typed({ value, onDone, ...input }: { value: string; /** Says what is wrong, if anything. */ onDone: (text: string) => string } & Omit<React.ComponentProps<"input">, "value" | "onChange" | "onBlur">) {
  const [text, setText] = useState(value);
  const [wrong, setWrong] = useState("");
  useEffect(() => setText(value), [value]);
  return (
    <span>
      <input
        {...input}
        value={text}
        aria-invalid={wrong ? true : undefined}
        onChange={(event) => {
          setText(event.target.value);
          setWrong("");
        }}
        onBlur={() => {
          if (text !== value) setWrong(onDone(text));
        }}
      />
      {wrong ? (
        <small className="notice error" role="alert">
          {wrong}
        </small>
      ) : null}
    </span>
  );
}

function OneChoice({ menu, options, onChange }: Props & { menu: StoreMenu }) {
  const [paste, setPaste] = useState("");
  const earlier = options.menus.slice(0, options.menus.findIndex((item) => item.id === menu.id)).filter((item) => item.kind === "menu" && item.choices.length);
  const set = (change: Partial<StoreMenu>) => onChange(changeMenu(options, menu.id, change));
  const setOption = (name: string, change: Partial<StoreMenu["choices"][number]>) => set({ choices: menu.choices.map((choice) => (choice.name === name ? { ...choice, ...change } : choice)) });
  return (
    <div className="form-grid store-ops-one">
      <label className="field">
        Name
        <input value={menu.name} maxLength={OPTION_LIMITS.name} onChange={(event) => set({ name: event.target.value })} />
      </label>
      <label className="field">
        Under the heading (optional)
        <input value={menu.group} maxLength={OPTION_LIMITS.name} placeholder="Action, Barrel…" onChange={(event) => set({ group: event.target.value })} />
      </label>
      <label className="field">
        How it is answered
        <select
          value={menu.kind}
          onChange={(event) => {
            if (event.target.value === "menu") return set({ kind: "menu" });
            const emptied = menu.choices.reduce((next, choice) => removeOption(next, menu.id, choice.name), options);
            onChange(changeMenu(emptied, menu.id, { kind: "text", choices: [] }));
          }}
        >
          <option value="menu">Chosen from a list</option>
          <option value="text">Typed in by the client</option>
        </select>
      </label>
      <label className="field">
        Help under it (optional)
        <input value={menu.hint} maxLength={OPTION_LIMITS.hint} onChange={(event) => set({ hint: event.target.value })} />
      </label>
      <label className="field full store-ops-check">
        <input type="checkbox" checked={menu.required} onChange={(event) => set({ required: event.target.checked })} />
        The client has to answer this before ordering
      </label>
      {earlier.length ? <Rule title="Ask this only for some earlier choices" only={menu.only} earlier={earlier} onChange={(only) => set({ only })} /> : null}
      {menu.kind === "menu" ? (
        <div className="field full store-ops-optionlist">
          {menu.choices.map((choice, at) => (
            <div key={at}>
              <div className="store-ops-option">
                <Typed
                  value={choice.name}
                  maxLength={OPTION_LIMITS.answer}
                  aria-label={`Option ${at + 1} of ${menu.name}`}
                  onDone={(text) => {
                    const name = text.trim().replace(/\s+/g, " ");
                    if (!name) return "Give it a name, or remove it.";
                    if (menu.choices.some((other, index) => index !== at && other.name.toLowerCase() === name.toLowerCase())) return "This option is already in the list.";
                    onChange(renameOption(options, menu.id, choice.name, name));
                    return "";
                  }}
                />
                <Typed
                  value={choice.add_cents ? String(choice.add_cents / 100) : ""}
                  inputMode="decimal"
                  placeholder="Adds R 0"
                  aria-label={`What ${choice.name} adds to the price in rand`}
                  onDone={(text) => {
                    const cents = randCents(text);
                    if (cents === null) return "Enter an amount.";
                    setOption(choice.name, { add_cents: cents });
                    return "";
                  }}
                />
                <button
                  className={SMALL}
                  type="button"
                  disabled={at === 0}
                  aria-label={`Move ${choice.name} up`}
                  onClick={() => {
                    const next = [...menu.choices];
                    next.splice(at - 1, 0, ...next.splice(at, 1));
                    set({ choices: next });
                  }}
                >
                  ↑
                </button>
                <button className={SMALL} type="button" aria-label={`Remove ${choice.name}`} onClick={() => onChange(removeOption(options, menu.id, choice.name))}>
                  Remove
                </button>
              </div>
              {earlier.length ? <Rule title={`Offer ${choice.name} only for some earlier choices`} only={choice.only} earlier={earlier} onChange={(only) => setOption(choice.name, { only })} /> : null}
            </div>
          ))}
          <label className="field">
            {menu.choices.length ? "Add more options" : "Add the options"}
            <textarea rows={3} value={paste} onChange={(event) => setPaste(event.target.value)} />
            <span className="field-help">One on each line. To add to the price, put a semicolon and the rand after it: Black; 500</span>
          </label>
          <div>
            <button
              className={SMALL}
              type="button"
              disabled={!paste.trim()}
              onClick={() => {
                set({ choices: [...menu.choices, ...pastedOptions(paste, menu.choices)].slice(0, OPTION_LIMITS.choices) });
                setPaste("");
              }}
            >
              Add to the list
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Which earlier choices something goes with. Nothing ticked means all of them. */
function Rule({ title, only, earlier, onChange }: { title: string; only: StoreOnly; earlier: StoreMenu[]; onChange: (only: StoreOnly) => void }) {
  const said = earlier
    .filter((menu) => only[menu.id])
    .map((menu) => `${menu.name}: ${only[menu.id].join(", ")}`)
    .join("; ");
  function tick(menu: StoreMenu, name: string, on: boolean) {
    const names = menu.choices.map((choice) => choice.name).filter((item) => (item === name ? on : only[menu.id]?.includes(item)));
    const rest = Object.fromEntries(Object.entries(only).filter(([id]) => id !== menu.id));
    onChange(names.length ? { ...rest, [menu.id]: names } : rest);
  }
  return (
    <details className="field full store-ops-rule">
      <summary>{said ? `Only with ${said}` : title}</summary>
      <span className="field-help">Tick what it goes with. With nothing ticked, it goes with everything.</span>
      {earlier.map((menu) => (
        <fieldset key={menu.id}>
          <legend>{menu.name}</legend>
          {menu.choices.map((choice) => (
            <label key={choice.name}>
              <input type="checkbox" checked={only[menu.id]?.includes(choice.name) ?? false} onChange={(event) => tick(menu, choice.name, event.target.checked)} /> {choice.name}
            </label>
          ))}
        </fieldset>
      ))}
    </details>
  );
}

const priceOf = (product: StoreProduct) => (product.priceCents === null ? "Get Quote" : formatStorePrice(product.priceCents));

/** Finds one of the store's own products by name, brand or spec. */
function Pick({ label, products, onPick }: { label: string; products: StoreProduct[]; onPick: (product: StoreProduct) => void }) {
  const [query, setQuery] = useState("");
  const found = query.trim() ? searchStoreProducts(products, query).slice(0, 8) : [];
  return (
    <div className="field full">
      <label>
        {label}
        <input type="search" value={query} placeholder="Name or brand" onChange={(event) => setQuery(event.target.value)} />
      </label>
      {query.trim() && !found.length ? <span className="field-help">No other product matches.</span> : null}
      {found.map((product) => (
        <div className="store-ops-found" key={product.id}>
          <ProductLine product={product} />
          <button
            className={SMALL}
            type="button"
            aria-label={`Choose ${product.title}`}
            onClick={() => {
              onPick(product);
              setQuery("");
            }}
          >
            Choose
          </button>
        </div>
      ))}
    </div>
  );
}
function ProductLine({ product, note }: { product: StoreProduct | undefined; note?: string }) {
  return (
    <>
      <span className="row-icon">{product?.images[0] ? <img src={product.images[0].src} alt="" width={40} height={40} style={{ objectFit: "contain" }} /> : null}</span>
      <span className="row-primary">
        <strong>{product?.title ?? "A product that is gone"}</strong>
        <small>{product ? [product.brand, priceOf(product), note].filter(Boolean).join(" · ") : "Remove it, or choose another"}</small>
      </span>
    </>
  );
}

function Versions({ options, onChange, products }: Props & { products: StoreProduct[] }) {
  const lists = options.menus.filter((menu) => menu.kind === "menu" && menu.choices.length);
  const used = lists.filter((menu) => options.versions.some((version) => version.picks[menu.id])).map((menu) => menu.id);
  const [ticked, setTicked] = useState<string[]>([]);
  const [picks, setPicks] = useState<StorePicks>({});
  const decides = lists.filter((menu) => used.includes(menu.id) || ticked.includes(menu.id));
  const wanted = Object.fromEntries(decides.filter((menu) => picks[menu.id]).map((menu) => [menu.id, picks[menu.id]]));
  const said = Object.values(wanted).join(", ");
  const double = options.versions.some((version) => picksKey(version.picks) === picksKey(wanted));
  return (
    <fieldset className="field full store-ops-fieldset">
      <legend>Choices that are products of their own</legend>
      <span className="field-help">
        Use this when each colour or size is a separate product with its own price, units and photos. Add each one to the store first (a draft is fine), then link it here. It is then sold from this page
        only. Skip it for anything made to order.
      </span>
      <div className="store-ops-ticks">
        {lists.map((menu) => (
          <label key={menu.id}>
            <input
              type="checkbox"
              checked={decides.includes(menu)}
              disabled={used.includes(menu.id)}
              onChange={(event) => setTicked(event.target.checked ? [...ticked, menu.id] : ticked.filter((id) => id !== menu.id))}
            />{" "}
            {menu.name || "New choice"}
          </label>
        ))}
      </div>
      {options.versions.map((version, at) => {
        const product = products.find((item) => item.id === version.productId);
        return (
          <div className="store-ops-found" key={picksKey(version.picks)}>
            <strong>
              {lists
                .filter((menu) => version.picks[menu.id])
                .map((menu) => version.picks[menu.id])
                .join(", ")}
            </strong>
            <ProductLine product={product} note={product?.priceCents === null ? "clients can’t choose it without a price" : ""} />
            <button className={SMALL} type="button" aria-label={`Remove the product for ${Object.values(version.picks).join(", ")}`} onClick={() => onChange({ ...options, versions: options.versions.filter((_, index) => index !== at) })}>
              Remove
            </button>
          </div>
        );
      })}
      {decides.length ? (
        <div className="form-grid">
          {decides.map((menu) => (
            <label className="field" key={menu.id}>
              {menu.name}
              <select value={picks[menu.id] ?? ""} onChange={(event) => setPicks({ ...picks, [menu.id]: event.target.value })}>
                <option value="">Choose</option>
                {menu.choices.map((choice) => (
                  <option key={choice.name}>{choice.name}</option>
                ))}
              </select>
            </label>
          ))}
          {said && double ? <span className="field-help full">This combination already has a product. Remove it above to change it.</span> : null}
          {said && !double ? (
            <Pick
              label={`Which product is ${said}?`}
              products={products}
              onPick={(product) => {
                onChange({ ...options, versions: [...options.versions, { picks: wanted, productId: product.id }] });
                setPicks({ ...picks, [Object.keys(wanted).at(-1)!]: "" });
              }}
            />
          ) : null}
        </div>
      ) : null}
    </fieldset>
  );
}

function Extras({ options, onChange, products, ownId }: Props & { products: StoreProduct[]; ownId: string }) {
  const { extras } = options;
  const set = (next: string[]) => onChange({ ...options, extras: next });
  const move = (at: number, by: number) => {
    const next = [...extras];
    next.splice(at + by, 0, ...next.splice(at, 1));
    set(next);
  };
  return (
    <fieldset className="field full store-ops-fieldset">
      <legend>Offered with this product</legend>
      <label className="field">
        Heading above them
        <input value={options.heading} maxLength={OPTION_LIMITS.heading} placeholder={DEFAULT_EXTRAS_HEADING} onChange={(event) => onChange({ ...options, heading: event.target.value })} />
      </label>
      <div className="form-actions">
        {HEADINGS.map((heading) => (
          <button key={heading} className={SMALL} type="button" aria-pressed={options.heading === heading} onClick={() => onChange({ ...options, heading })}>
            {heading}
          </button>
        ))}
      </div>
      {extras.map((id, at) => {
        const product = products.find((item) => item.id === id);
        return (
          <div className="store-ops-found" key={id}>
            <ProductLine product={product} note={product && !product.active ? "draft, so clients don’t see it here yet" : ""} />
            <button className={SMALL} type="button" aria-label={`Move ${product?.title ?? "this product"} up`} disabled={at === 0} onClick={() => move(at, -1)}>
              ↑
            </button>
            <button className={SMALL} type="button" aria-label={`Move ${product?.title ?? "this product"} down`} disabled={at === extras.length - 1} onClick={() => move(at, 1)}>
              ↓
            </button>
            <button className={SMALL} type="button" aria-label={`Remove ${product?.title ?? "this product"}`} onClick={() => set(extras.filter((other) => other !== id))}>
              Remove
            </button>
          </div>
        );
      })}
      {extras.length < OPTION_LIMITS.extras ? <Pick label="Add a product" products={products.filter((product) => product.id !== ownId && !extras.includes(product.id))} onPick={(product) => set([...extras, product.id])} /> : null}
    </fieldset>
  );
}

function CopyTo({ options, busy, onCopy }: { options: StoreOptions; busy: boolean; onCopy?: (what: "menus" | "extras", shelf: string, replace: boolean) => void }) {
  const [what, setWhat] = useState<"menus" | "extras">(options.menus.length ? "menus" : "extras");
  const [shelf, setShelf] = useState("");
  const [replace, setReplace] = useState(false);
  return (
    <fieldset className="field full store-ops-fieldset">
      <legend>Use the same on other products</legend>
      <div className="form-grid">
        <label className="field">
          Copy
          <select value={what} onChange={(event) => setWhat(event.target.value as typeof what)}>
            <option value="menus">What the client chooses</option>
            <option value="extras">What is offered with it</option>
          </select>
        </label>
        <label className="field">
          To every product on
          <select value={shelf} onChange={(event) => setShelf(event.target.value)}>
            <option value="">Choose a shelf</option>
            {STORE_SHELVES.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field full store-ops-check">
          <input type="checkbox" checked={replace} onChange={(event) => setReplace(event.target.checked)} />
          Also replace what those products already have
        </label>
      </div>
      <div className="form-actions">
        <button className={SMALL} type="button" disabled={busy || !onCopy || !shelf || !(what === "menus" ? options.menus.length : options.extras.length)} onClick={() => onCopy?.(what, shelf, replace)}>
          Copy
        </button>
        {onCopy ? null : <span className="field-help">Save first, then copy.</span>}
      </div>
    </fieldset>
  );
}
