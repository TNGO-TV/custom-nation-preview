import { buildSpecSections, emptyBuild, specLabel, type RifleBuild, type SpecSection } from "./rifle-builder.ts";

/**
 * Staff "new quote request" email, laid out so a quote can be priced straight from it:
 * client block with Reply / WhatsApp / Operations buttons, then every item and every choice on its own line.
 *
 * The Worker sends from the Hostinger mailbox on its token, so Outlook's Reply goes to that mailbox,
 * not the client. The "Reply to client" button opens a mail to the client instead.
 */

export type QuoteMailInput = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  message: string;
  line_items_json: string;
  build_json?: string;
  created_at: string;
};

export type QuoteMail = { subject: string; text: string; html: string; sections: SpecSection[] };

const OPERATIONS_URL = "https://customnation.co.za/operations";

export function quoteReference(id: string) {
  return id.slice(0, 8).toUpperCase();
}

function parseBuild(raw?: string): RifleBuild | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as unknown;
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    return { ...emptyBuild(), ...(value as Partial<RifleBuild>) };
  } catch {
    return null;
  }
}

type RawLine = { name?: unknown; code?: unknown; sku?: unknown; qty?: unknown; stepKey?: unknown };

function parseLines(raw: string): RawLine[] {
  try {
    const value = JSON.parse(raw) as unknown;
    return Array.isArray(value) ? (value.filter((line) => line && typeof line === "object") as RawLine[]) : [];
  } catch {
    return [];
  }
}

/** Items as labelled sections: the rifle build when there is one, otherwise each stored line. */
export function quoteSections(quote: Pick<QuoteMailInput, "line_items_json" | "build_json">): SpecSection[] {
  const build = parseBuild(quote.build_json);
  if (build) {
    const sections = buildSpecSections(build);
    if (sections.length) return sections;
  }
  return parseLines(quote.line_items_json).flatMap((line, index) => {
    const name = typeof line.name === "string" ? line.name.trim() : "";
    const code = [line.code, line.sku].find((value) => typeof value === "string" && value.trim()) as string | undefined;
    if (!name && !code) return [];
    const parts = name.split(" · ").map((part) => part.trim()).filter(Boolean);
    const rows: Array<[string, string]> = [];
    if (parts.length) rows.push(["Item", parts[0]]);
    parts.slice(1).forEach((part, i) => {
      const colon = part.indexOf(": ");
      rows.push(colon > 0 && colon < 30 ? [part.slice(0, colon), part.slice(colon + 2)] : [`Option ${i + 1}`, part]);
    });
    if (typeof line.qty === "number" && line.qty > 1) rows.push(["Quantity", String(line.qty)]);
    if (code) rows.push(["Ref", code.trim()]);
    const title = typeof line.stepKey === "string" && line.stepKey ? specLabel(line.stepKey) : `Item ${index + 1}`;
    return [{ title, rows }];
  });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] as string);
}

function phoneDigits(phone: string) {
  return phone.replace(/\D/g, "");
}

function displayPhone(phone: string) {
  const digits = phoneDigits(phone);
  return digits ? `+${digits}` : "";
}

function dateLabel(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-ZA", { timeZone: "Africa/Johannesburg", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function staffQuoteEmail(quote: QuoteMailInput, extra: string[] = []): QuoteMail {
  const reference = quoteReference(quote.id);
  const name = quote.full_name.trim() || "Client";
  const phone = displayPhone(quote.phone);
  const digits = phoneDigits(quote.phone);
  const when = dateLabel(quote.created_at);
  const sections = quoteSections(quote);
  const note = quote.message.trim();
  const replySubject = `Your Custom Nation quote ${reference}`;
  const replyHref = `mailto:${quote.email}?subject=${encodeURIComponent(replySubject)}`;
  const subject = `New quote request ${reference} from ${name}`;

  const text = [
    `NEW QUOTE REQUEST ${reference}`,
    when ? `Received ${when}` : "",
    "",
    "CLIENT",
    `Name:   ${name}`,
    `Email:  ${quote.email}`,
    phone ? `Phone:  ${phone} (WhatsApp https://wa.me/${digits})` : "",
    "",
    ...sections.flatMap((section) => [section.title.toUpperCase(), ...section.rows.map(([label, value]) => `  ${`${label}:`.padEnd(11)} ${value}`), ""]),
    note ? "CLIENT NOTE" : "",
    note,
    note ? "" : "",
    ...extra.filter(Boolean),
    `Reply to the client: ${quote.email} (Outlook's Reply goes to the sending mailbox, not the client)`,
    `Open in Operations: ${OPERATIONS_URL}`,
  ]
    .filter((line, index, all) => !(line === "" && all[index - 1] === ""))
    .join("\n");

  const ink = "#242722";
  const muted = "#686b60";
  const red = "#ad322c";
  const line = "#e3dfd4";
  const button = (href: string, label: string, primary: boolean) =>
    `<a href="${escapeHtml(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:11px 18px;background:${primary ? red : "#ffffff"};color:${primary ? "#ffffff" : ink};border:1px solid ${primary ? red : ink};text-decoration:none;font:600 13px/1 Arial,Helvetica,sans-serif;">${escapeHtml(label)}</a>`;
  const row = ([label, value]: [string, string]) =>
    `<tr><td style="padding:9px 12px;border-top:1px solid ${line};width:130px;color:${muted};font:600 12px/1.4 Arial,Helvetica,sans-serif;text-transform:uppercase;letter-spacing:.04em;vertical-align:top;">${escapeHtml(label)}</td><td style="padding:9px 12px;border-top:1px solid ${line};color:${ink};font:15px/1.45 Arial,Helvetica,sans-serif;">${escapeHtml(value)}</td></tr>`;
  const sectionHtml = (section: SpecSection, index: number) =>
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 18px;background:#ffffff;border:1px solid ${line};">
<tr><td colspan="2" style="padding:12px;background:${ink};color:#fcfaf4;font:700 13px/1 Arial,Helvetica,sans-serif;letter-spacing:.08em;text-transform:uppercase;">${index + 1}. ${escapeHtml(section.title)}</td></tr>
${section.rows.map(row).join("\n")}
</table>`;

  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#f2efe7;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2efe7;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;width:100%;">
<tr><td style="padding:0 0 4px;border-left:4px solid ${red};padding-left:12px;">
<p style="margin:0;color:${red};font:700 12px/1.4 Arial,Helvetica,sans-serif;letter-spacing:.08em;">NEW QUOTE REQUEST</p>
<h1 style="margin:2px 0 0;color:${ink};font:700 26px/1.2 Arial,Helvetica,sans-serif;">${escapeHtml(reference)} · ${escapeHtml(name)}</h1>
${when ? `<p style="margin:4px 0 0;color:${muted};font:13px/1.4 Arial,Helvetica,sans-serif;">Received ${escapeHtml(when)}</p>` : ""}
</td></tr>
<tr><td style="padding:20px 0 8px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#ffffff;border:1px solid ${line};">
<tr><td colspan="2" style="padding:12px;color:${ink};font:700 13px/1 Arial,Helvetica,sans-serif;letter-spacing:.08em;">CLIENT</td></tr>
${row(["Name", name])}
${row(["Email", quote.email])}
${phone ? row(["Phone", phone]) : ""}
</table>
</td></tr>
<tr><td style="padding:8px 0 16px;">
${button(replyHref, `Reply to ${name.split(" ")[0] || "client"}`, true)}${digits ? button(`https://wa.me/${digits}`, "WhatsApp", false) : ""}${button(OPERATIONS_URL, "Open in Operations", false)}
</td></tr>
<tr><td>
<p style="margin:0 0 10px;color:${ink};font:700 13px/1 Arial,Helvetica,sans-serif;letter-spacing:.08em;">ITEMS TO QUOTE</p>
${sections.length ? sections.map(sectionHtml).join("\n") : `<p style="margin:0 0 18px;color:${muted};font:15px/1.5 Arial,Helvetica,sans-serif;">No items were attached. See the client note.</p>`}
</td></tr>
${note ? `<tr><td style="padding:0 0 18px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid ${line};border-left:4px solid ${red};"><tr><td style="padding:14px 16px;"><p style="margin:0 0 6px;color:${ink};font:700 12px/1 Arial,Helvetica,sans-serif;letter-spacing:.08em;">CLIENT NOTE</p><p style="margin:0;color:${ink};font:15px/1.55 Arial,Helvetica,sans-serif;">${escapeHtml(note).replace(/\n/g, "<br>")}</p></td></tr></table></td></tr>` : ""}
${extra.filter(Boolean).map((item) => `<tr><td style="padding:0 0 8px;color:${muted};font:13px/1.5 Arial,Helvetica,sans-serif;">${escapeHtml(item)}</td></tr>`).join("\n")}
<tr><td style="padding:12px 0 0;border-top:1px solid ${line};color:${muted};font:12px/1.5 Arial,Helvetica,sans-serif;">Use “Reply to ${escapeHtml(name.split(" ")[0] || "client")}” to answer the client. Outlook’s own Reply goes to the sending mailbox, not the client.</td></tr>
</table>
</td></tr></table>
</body></html>`;

  return { subject, text, html, sections };
}
