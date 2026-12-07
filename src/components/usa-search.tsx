import { useEffect, useRef, useState, type FormEvent } from "react";
import { formatRand, productLabel, setUsaQuoteDraft, type UsaQuoteDraft, type UsaQuotePart } from "@/lib/usa-quote-draft";

type Result = UsaQuoteDraft & {
  image: string | null;
  indicative: boolean;
  attributes?: Record<string, string>;
  stock?: { inStock: boolean | null; totalQuantity: number | null; distributors: number | null };
  fflRequired?: boolean;
  hazmat?: boolean;
  priceBlocked?: boolean;
};

function specLine(item: Result): string {
  const a = item.attributes || {};
  return [a.caliber || a.gauge, a.action_type, a.barrel_length ? `${a.barrel_length}" barrel` : "", a.capacity ? `${a.capacity} rd` : ""].filter(Boolean).join(" · ");
}

function stockLine(item: Result): { text: string; on: boolean } | null {
  const s = item.stock;
  if (!s || s.inStock == null) return null;
  if (!s.inStock) return { text: "Currently out of stock in the US", on: false };
  return { text: "Available in the US", on: true };
}

type SearchState =
  | { kind: "idle" }
  | { kind: "searching"; q: string }
  | { kind: "done"; q: string; results: Result[]; exactMatch: boolean | null; message: string }
  | { kind: "error"; q: string; error: string };

type Setup = {
  centre: Result;
  groups: { role: string; products: Result[] }[];
  picks: Record<string, string>;
};

type SetupState =
  | { kind: "closed" }
  | { kind: "loading"; id: string }
  | { kind: "none"; id: string }
  | { kind: "open"; id: string; setup: Setup; chosen: Record<string, string | null> };

const MIN_CHARS = 2;

/** Quick searches. The feed grows; these stay useful whatever is in it. */
const QUICK = ["Staccato", "Pistols", "Optics", "Holsters", "Triggers", "Lights", "Magazines", "Chassis", "Barrels"];

/** SA–USA live search: RIG (Tervory AI) plus Custom Nation's own catalogue, through /api/usa/search. */
export function UsaSearch() {
  const [q, setQ] = useState("");
  const [state, setState] = useState<SearchState>({ kind: "idle" });
  const [setup, setSetup] = useState<SetupState>({ kind: "closed" });
  const [selectedBrand, setSelectedBrand] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const timer = useRef<number | null>(null);
  const abort = useRef<AbortController | null>(null);
  const seq = useRef(0);
  const panelRef = useRef<HTMLDivElement | null>(null);

  async function run(term: string) {
    const query = term.trim();
    if (query.length < MIN_CHARS) {
      setState({ kind: "idle" });
      return;
    }
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    const mine = ++seq.current;
    setState({ kind: "searching", q: query });
    setSetup({ kind: "closed" });
    setSelectedBrand("");
    setSelectedCategory("");
    setAvailableOnly(false);
    try {
      const response = await fetch(`/api/usa/search?${new URLSearchParams({ q: query })}`, {
        signal: controller.signal,
        headers: { accept: "application/json" },
      });
      const body = (await response.json()) as {
        ok?: boolean;
        error?: string;
        results?: Result[];
        exactMatch?: boolean | null;
        message?: string;
      };
      if (mine !== seq.current) return;
      if (!response.ok || !body.ok) {
        setState({ kind: "error", q: query, error: body.error || "Search did not complete. Try again." });
        return;
      }
      setState({
        kind: "done",
        q: query,
        results: Array.isArray(body.results) ? body.results : [],
        exactMatch: typeof body.exactMatch === "boolean" ? body.exactMatch : null,
        message: body.message || "",
      });
    } catch (error) {
      if ((error as Error).name === "AbortError" || mine !== seq.current) return;
      setState({ kind: "error", q: query, error: "Search did not complete. Try again." });
    }
  }

  function onInput(value: string) {
    setQ(value);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void run(value), 320);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (timer.current) window.clearTimeout(timer.current);
    void run(q);
  }

  function quick(term: string) {
    setQ(term);
    if (timer.current) window.clearTimeout(timer.current);
    void run(term);
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initial = (params.get("q") || "").trim();
    if (initial) {
      setQ(initial);
      void run(initial);
    }
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
      abort.current?.abort();
    };
    // Mount-only: fill from ?q= and run that search once.
  }, []);

  function toDraft(item: Result, parts?: UsaQuotePart[]): UsaQuoteDraft {
    return {
      id: item.id,
      source: item.source,
      name: item.name,
      brand: item.brand,
      category: item.category,
      priceZar: item.priceZar,
      code: item.code,
      parts: parts && parts.length > 0 ? parts : undefined,
    };
  }

  function handOff(draft: UsaQuoteDraft) {
    setUsaQuoteDraft(draft);
    const target = document.getElementById("send-a-link");
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => {
      document.querySelector<HTMLElement>("#send-a-link textarea[name=note]")?.focus({ preventScroll: true });
    }, 450);
  }

  async function openSetup(item: Result) {
    if (setup.kind !== "closed" && setup.id === item.id) {
      setSetup({ kind: "closed" });
      return;
    }
    setSetup({ kind: "loading", id: item.id });
    try {
      const response = await fetch(`/api/usa/setup?${new URLSearchParams({ id: item.id })}`, { headers: { accept: "application/json" } });
      const body = (await response.json()) as { ok?: boolean; centre?: Result | null; groups?: Setup["groups"]; picks?: Record<string, string> };
      if (!response.ok || !body.ok || !body.centre || !body.groups || body.groups.length === 0) {
        setSetup({ kind: "none", id: item.id });
        return;
      }
      const picks = body.picks || {};
      const chosen: Record<string, string | null> = {};
      for (const group of body.groups) chosen[group.role] = picks[group.role] && group.products.some((p) => p.id === picks[group.role]) ? picks[group.role] : null;
      setSetup({ kind: "open", id: item.id, setup: { centre: body.centre, groups: body.groups, picks }, chosen });
      window.setTimeout(() => panelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);
    } catch {
      setSetup({ kind: "none", id: item.id });
    }
  }

  function toggle(role: string, id: string) {
    if (setup.kind !== "open") return;
    setSetup({ ...setup, chosen: { ...setup.chosen, [role]: setup.chosen[role] === id ? null : id } });
  }

  function chosenParts(): UsaQuotePart[] {
    if (setup.kind !== "open") return [];
    const parts: UsaQuotePart[] = [];
    for (const group of setup.setup.groups) {
      const id = setup.chosen[group.role];
      const product = id ? group.products.find((p) => p.id === id) : null;
      if (product) parts.push({ role: group.role, id: product.id, name: product.name, brand: product.brand, priceZar: product.priceZar });
    }
    return parts;
  }

  const allResults = state.kind === "done" ? state.results : [];
  const brands = Array.from(new Set(allResults.map((r) => r.brand).filter(Boolean))).sort();
  const categories = Array.from(new Set(allResults.map((r) => r.category).filter(Boolean))).sort();
  const hasFilters = Boolean(selectedBrand || selectedCategory || availableOnly);
  const filteredResults = allResults.filter((item) => {
    if (selectedBrand && item.brand !== selectedBrand) return false;
    if (selectedCategory && item.category !== selectedCategory) return false;
    if (availableOnly && item.stock?.inStock !== true) return false;
    return true;
  });

  const status =
    state.kind === "searching"
      ? "Searching…"
      : state.kind === "error"
        ? state.error
        : state.kind === "done"
          ? allResults.length === 0
            ? "Nothing matched that yet. Paste a US link below and we will source it."
            : hasFilters
              ? `${filteredResults.length} of ${allResults.length} products matching filters`
              : state.exactMatch === false
                ? state.message || "No exact match for that model — closest matches:"
                : `${allResults.length} ${allResults.length === 1 ? "product" : "products"}`
          : "";

  const setupDraft = setup.kind === "open" ? toDraft(setup.setup.centre, chosenParts()) : null;

  return (
    <div className="usa-search">
      <form className="usa-search-bar" role="search" onSubmit={onSubmit}>
        <label htmlFor="usa-search-input" className="sr-only">
          Search products
        </label>
        <span className="usa-search-icon" aria-hidden="true">
          ⌕
        </span>
        <input
          id="usa-search-input"
          className="usa-search-input"
          type="search"
          value={q}
          onChange={(event) => onInput(event.target.value)}
          placeholder="Search 500,000+ US products — brand, model or part"
          autoComplete="off"
          enterKeyHint="search"
          maxLength={80}
        />
        <button type="submit" className="usa-search-button">
          Search
        </button>
      </form>
      <ul className="usa-quick" aria-label="Quick searches">
        {QUICK.map((term) => (
          <li key={term}>
            <button type="button" className={q.trim().toLowerCase() === term.toLowerCase() ? "is-on" : undefined} onClick={() => quick(term)}>
              {term}
            </button>
          </li>
        ))}
      </ul>
      {state.kind === "done" && allResults.length > 1 ? (
        <div className="usa-filters" role="region" aria-label="Filter search results">
          {brands.length > 1 ? (
            <label className="usa-filter-select">
              <span className="sr-only">Filter by brand</span>
              <select value={selectedBrand} onChange={(e) => setSelectedBrand(e.target.value)} aria-label="Brand">
                <option value="">All brands ({brands.length})</option>
                {brands.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </label>
          ) : null}
          {categories.length > 1 ? (
            <label className="usa-filter-select">
              <span className="sr-only">Filter by category</span>
              <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} aria-label="Category">
                <option value="">All categories ({categories.length})</option>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
          ) : null}
          <button
            type="button"
            className={availableOnly ? "usa-filter-chip is-on" : "usa-filter-chip"}
            aria-pressed={availableOnly}
            onClick={() => setAvailableOnly((prev) => !prev)}
          >
            Available in the US
          </button>
          {hasFilters ? (
            <button
              type="button"
              className="usa-filter-clear"
              onClick={() => {
                setSelectedBrand("");
                setSelectedCategory("");
                setAvailableOnly(false);
              }}
            >
              Clear filters
            </button>
          ) : null}
        </div>
      ) : null}
      <p className="usa-search-status" role="status" aria-live="polite">
        {status}
      </p>
      {state.kind === "done" && filteredResults.length > 0 ? (
        <ul className="usa-results">
          {filteredResults.map((item) => {
            const open = setup.kind !== "closed" && setup.id === item.id;
            const stock = stockLine(item);
            return (
              <li key={item.id} className={open ? "usa-result is-open" : "usa-result"}>
                {item.image ? (
                  <span className="usa-result-media">
                    <img src={item.image} alt="" loading="lazy" />
                  </span>
                ) : null}
                <div className="usa-result-body">
                  <p className="usa-result-meta">{[item.brand, item.category].filter(Boolean).join(" · ")}</p>
                  <h3 className="usa-result-name">{item.name}</h3>
                  {specLine(item) ? <p className="usa-result-spec">{specLine(item)}</p> : null}
                  <p className="usa-result-price">
                    {item.priceZar ? (
                      <>
                        <strong>{formatRand(item.priceZar)}</strong>
                        <span>{item.indicative ? "indicative, landed in SA" : "landed in SA"}</span>
                      </>
                    ) : (
                      <span>{item.priceBlocked ? "Priced in your quote · import rules apply" : "Priced in your quote"}</span>
                    )}
                  </p>
                  {stock ? <p className={stock.on ? "usa-result-stock is-on" : "usa-result-stock"}>{stock.text}</p> : null}
                  <div className="usa-result-actions">
                    <button type="button" className="hb-button is-red usa-result-cta" onClick={() => handOff(toDraft(item))}>
                      Get your quote →
                    </button>
                    {item.source === "rig" ? (
                      <button type="button" className="usa-result-link" onClick={() => void openSetup(item)} aria-expanded={open}>
                        {setup.kind === "loading" && setup.id === item.id ? "Loading…" : open ? "Close setup" : "Complete your setup"}
                      </button>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}

      {setup.kind === "none" ? (
        <p className="usa-search-status" role="status">
          No approved parts fit this product yet. Request the quote and we will match the parts for you.
        </p>
      ) : null}

      {setup.kind === "open" && setupDraft ? (
        <div className="usa-setup" ref={panelRef} aria-label={`Complete your ${setup.setup.centre.name} setup`}>
          <div className="usa-setup-head">
            <p className="usa-result-meta">Complete your setup</p>
            <h3 className="usa-setup-title">{productLabel(setup.setup.centre.brand, setup.setup.centre.name)}</h3>
            <p className="usa-setup-lead">Parts RIG has approved as a fit. One per role; tap to swap or remove. Your quote prices the whole setup.</p>
          </div>
          <div className="usa-setup-groups">
            {setup.setup.groups.map((group) => (
              <section key={group.role} className="usa-setup-group">
                <h4>{group.role}</h4>
                <ul>
                  {group.products.map((product) => {
                    const on = setup.chosen[group.role] === product.id;
                    return (
                      <li key={product.id}>
                        <button type="button" className={on ? "usa-part is-on" : "usa-part"} aria-pressed={on} onClick={() => toggle(group.role, product.id)}>
                          <span className="usa-part-name">{product.name}</span>
                          <span className="usa-part-brand">{product.brand}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
          <aside className="usa-setup-sum">
            <p className="usa-result-meta">Your setup</p>
            <ul>
              <li>
                <span>{setup.setup.centre.name}</span>
              </li>
              {chosenParts().map((part) => (
                <li key={part.id}>
                  <span>{part.name}</span>
                </li>
              ))}
            </ul>
            <button type="button" className="hb-button is-red" onClick={() => handOff(setupDraft)}>
              Get your quote for this setup →
            </button>
          </aside>
        </div>
      ) : null}

      <p className="usa-preview-tag">
        <span>LIVE SEARCH</span> Powered by RIG · Tervory AI
      </p>
    </div>
  );
}
