import { quoteSections } from "@/lib/quote-mail";

/**
 * Every item on a quote request, each choice on its own labelled line.
 * Same layout as the staff email, so Operations, the client portal and the mail all read alike.
 */
export function QuoteItems({ quote, compact }: { quote: { line_items_json?: unknown; build_json?: unknown }; compact?: boolean }) {
  const sections = quoteSections({
    line_items_json: typeof quote.line_items_json === "string" ? quote.line_items_json : "[]",
    build_json: typeof quote.build_json === "string" ? quote.build_json : undefined,
  });
  if (!sections.length) return null;
  return (
    <div className={compact ? "quote-items is-compact" : "quote-items"}>
      {sections.map((section, index) => (
        <section key={`${section.title}-${index}`} className="quote-items-part" aria-label={section.title}>
          <h4>
            <span>{index + 1}.</span> {section.title}
          </h4>
          <dl>
            {section.rows.map(([label, value], rowIndex) => (
              <div key={`${label}-${rowIndex}`} className={label === "Ref" ? "is-ref" : undefined}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

/** One-line title for a quote card: the first part's make and model. */
export function quoteTitle(quote: { line_items_json?: unknown; build_json?: unknown }): string {
  const sections = quoteSections({
    line_items_json: typeof quote.line_items_json === "string" ? quote.line_items_json : "[]",
    build_json: typeof quote.build_json === "string" ? quote.build_json : undefined,
  });
  if (!sections.length) return "";
  const kinds = sections.map((section) => section.title).filter((title) => !/^Item \d+$/.test(title));
  if (kinds.length > 1) return `Rifle build · ${kinds.join(", ")}`;
  const first = Object.fromEntries(sections[0].rows) as Record<string, string>;
  return [first.Make, first.Model, first.Item].filter(Boolean).join(" ") || sections[0].title;
}
