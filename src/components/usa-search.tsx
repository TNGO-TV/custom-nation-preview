import { useEffect, useRef, useState, type FormEvent } from "react";
import { formatRand, setUsaQuoteDraft, type UsaQuoteDraft } from "@/lib/usa-quote-draft";

type Result = UsaQuoteDraft & { image: string | null; indicative: boolean };

type SearchState =
  | { kind: "idle" }
  | { kind: "searching"; q: string }
  | { kind: "done"; q: string; results: Result[]; exactMatch: boolean | null; message: string }
  | { kind: "error"; q: string; error: string };

const MIN_CHARS = 2;

/** SA–USA live search: RIG (Tervory AI) plus Custom Nation's own catalogue, through /api/usa/search. */
export function UsaSearch() {
  const [q, setQ] = useState("");
  const [state, setState] = useState<SearchState>({ kind: "idle" });
  const timer = useRef<number | null>(null);
  const abort = useRef<AbortController | null>(null);
  const seq = useRef(0);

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

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
      abort.current?.abort();
    },
    [],
  );

  function quote(item: Result) {
    setUsaQuoteDraft({
      id: item.id,
      source: item.source,
      name: item.name,
      brand: item.brand,
      category: item.category,
      priceZar: item.priceZar,
      code: item.code,
    });
    const target = document.getElementById("send-a-link");
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => {
      (document.querySelector<HTMLElement>("#send-a-link textarea[name=note]") ?? undefined)?.focus({ preventScroll: true });
    }, 450);
  }

  const status =
    state.kind === "searching"
      ? "Searching…"
      : state.kind === "error"
        ? state.error
        : state.kind === "done"
          ? state.results.length === 0
            ? "Nothing matched that yet. Paste a US link below and we will source it."
            : state.exactMatch === false
              ? state.message || "No exact match for that model — closest matches:"
              : `${state.results.length} ${state.results.length === 1 ? "product" : "products"}`
          : "";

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
          placeholder="Search any product — brand, model or part"
          autoComplete="off"
          enterKeyHint="search"
          maxLength={80}
        />
        <button type="submit" className="usa-search-button">
          Search
        </button>
      </form>
      <p className="usa-search-status" role="status" aria-live="polite">
        {status}
      </p>
      {state.kind === "done" && state.results.length > 0 ? (
        <ul className="usa-results">
          {state.results.map((item) => (
            <li key={item.id} className="usa-result">
              {item.image ? (
                <span className="usa-result-media">
                  <img src={item.image} alt="" loading="lazy" />
                </span>
              ) : null}
              <div className="usa-result-body">
                <p className="usa-result-meta">{[item.brand, item.category].filter(Boolean).join(" · ")}</p>
                <h3 className="usa-result-name">{item.name}</h3>
                <p className="usa-result-price">
                  {item.priceZar ? (
                    <>
                      <strong>{formatRand(item.priceZar)}</strong>
                      <span>{item.indicative ? "indicative, landed in SA" : "landed in SA"}</span>
                    </>
                  ) : (
                    <span>Priced in your quote</span>
                  )}
                </p>
                <button type="button" className="hb-button is-red usa-result-cta" onClick={() => quote(item)}>
                  Get your quote →
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="usa-preview-tag">
        <span>LIVE SEARCH</span> Powered by RIG · Tervory AI
      </p>
    </div>
  );
}
