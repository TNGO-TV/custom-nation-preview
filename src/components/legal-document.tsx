import { marked } from "marked";

export function LegalDocument({ markdown }: { markdown: string }) {
  const html = marked.parse(markdown, { async: false, gfm: true }).replaceAll(
    /<table>[\s\S]*?<\/table>/g,
    (table) => `<div class="legal-table">${table}</div>`,
  );
  return <article className="legal-doc wrap" dangerouslySetInnerHTML={{ __html: html }} />;
}
