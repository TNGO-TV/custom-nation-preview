import { Marked, Renderer, type Tokens } from "marked";

// CMS notices may format text, but must not embed markup or load media.
// Keep this renderer local to legal notices so other Markdown views are untouched.
class NoticeRenderer extends Renderer {
  override html() { return ""; }
  override image() { return ""; }

  override link(token: Tokens.Link) {
    const { href } = token;
    const allowed = /^(?:\/(?!\/)|#|https:\/\/|mailto:|tel:)/i.test(href)
      && !/[\s\\<>"'\u0000-\u001f\u007f]/.test(href);
    if (!allowed || /&(?:#|[a-z]+;)/i.test(href)) return this.parser.parseInline(token.tokens);
    return super.link(token);
  }
}

const notices = new Marked();
notices.setOptions({ renderer: new NoticeRenderer(), gfm: true });

export function LegalDocument({ markdown }: { markdown: string }) {
  const html = notices.parse(markdown, { async: false }).replaceAll(
    /<table>[\s\S]*?<\/table>/g,
    (table) => `<div class="legal-table">${table}</div>`,
  );
  return <article className="legal-doc wrap" dangerouslySetInnerHTML={{ __html: html }} />;
}
