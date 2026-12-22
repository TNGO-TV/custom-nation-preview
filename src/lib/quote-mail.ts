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

export const ACCOUNT_URL = "https://customnation.co.za/account";
export const SALES_EMAIL = "sales@customnation.co.za";
export const SALES_PHONE = "+27 68 637 3249";
export const SALES_WHATSAPP = "https://wa.me/27686373249";

const INK = "#242722";
const MUTED = "#686b60";
const RED = "#ad322c";
const LINE = "#e3dfd4";
const FONT = "Arial,Helvetica,sans-serif";

type Button = { href: string; label: string; primary?: boolean };

function buttonHtml({ href, label, primary }: Button) {
  return `<a href="${escapeHtml(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:11px 18px;background:${primary ? RED : "#ffffff"};color:${primary ? "#ffffff" : INK};border:1px solid ${primary ? RED : INK};text-decoration:none;font:600 13px/1 ${FONT};">${escapeHtml(label)}</a>`;
}

function rowHtml([label, value]: [string, string]) {
  return `<tr><td style="padding:9px 12px;border-top:1px solid ${LINE};width:130px;color:${MUTED};font:600 12px/1.4 ${FONT};text-transform:uppercase;letter-spacing:.04em;vertical-align:top;">${escapeHtml(label)}</td><td style="padding:9px 12px;border-top:1px solid ${LINE};color:${INK};font:15px/1.45 ${FONT};">${escapeHtml(value)}</td></tr>`;
}

function tableHtml(title: string, rows: Array<[string, string]>, dark: boolean) {
  const head = dark
    ? `<tr><td colspan="2" style="padding:12px;background:${INK};color:#fcfaf4;font:700 13px/1 ${FONT};letter-spacing:.08em;text-transform:uppercase;">${escapeHtml(title)}</td></tr>`
    : `<tr><td colspan="2" style="padding:12px;color:${INK};font:700 13px/1 ${FONT};letter-spacing:.08em;text-transform:uppercase;">${escapeHtml(title)}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 18px;background:#ffffff;border:1px solid ${LINE};">
${head}
${rows.map(rowHtml).join("\n")}
</table>`;
}

function textBlock(title: string, rows: Array<[string, string]>) {
  return [title.toUpperCase(), ...rows.map(([label, value]) => `  ${`${label}:`.padEnd(11)} ${value}`), ""];
}

type Layout = {
  eyebrow: string;
  heading: string;
  sub?: string;
  intro?: string[];
  client?: Array<[string, string]>;
  buttons: Button[];
  sections?: SpecSection[];
  sectionsTitle?: string;
  note?: { title: string; body: string };
  facts?: Array<[string, string]>;
  factsTitle?: string;
  extra?: string[];
  footer: string;
};

export function renderLayout(layout: Layout): { html: string; text: string } {
  const sections = layout.sections || [];
  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#f2efe7;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2efe7;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;width:100%;">
<tr><td style="padding:0 0 4px 12px;border-left:4px solid ${RED};">
<p style="margin:0;color:${RED};font:700 12px/1.4 ${FONT};letter-spacing:.08em;">${escapeHtml(layout.eyebrow)}</p>
<h1 style="margin:2px 0 0;color:${INK};font:700 26px/1.2 ${FONT};">${escapeHtml(layout.heading)}</h1>
${layout.sub ? `<p style="margin:4px 0 0;color:${MUTED};font:13px/1.4 ${FONT};">${escapeHtml(layout.sub)}</p>` : ""}
</td></tr>
${(layout.intro || []).map((p) => `<tr><td style="padding:16px 0 0;color:${INK};font:15px/1.6 ${FONT};">${escapeHtml(p)}</td></tr>`).join("\n")}
${layout.client ? `<tr><td style="padding:20px 0 0;">${tableHtml("Client", layout.client, false)}</td></tr>` : ""}
${layout.facts ? `<tr><td style="padding:20px 0 0;">${tableHtml(layout.factsTitle || "Quotation", layout.facts, false)}</td></tr>` : ""}
<tr><td style="padding:${layout.client || layout.facts ? "0" : "20px"} 0 16px;">${layout.buttons.map(buttonHtml).join("")}</td></tr>
${layout.sectionsTitle ? `<tr><td>
<p style="margin:0 0 10px;color:${INK};font:700 13px/1 ${FONT};letter-spacing:.08em;">${escapeHtml(layout.sectionsTitle)}</p>
${sections.length ? sections.map((section, index) => tableHtml(`${index + 1}. ${section.title}`, section.rows, true)).join("\n") : `<p style="margin:0 0 18px;color:${MUTED};font:15px/1.5 ${FONT};">No items were attached. See the note below.</p>`}
</td></tr>` : ""}
${layout.note && layout.note.body ? `<tr><td style="padding:0 0 18px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid ${LINE};border-left:4px solid ${RED};"><tr><td style="padding:14px 16px;"><p style="margin:0 0 6px;color:${INK};font:700 12px/1 ${FONT};letter-spacing:.08em;">${escapeHtml(layout.note.title)}</p><p style="margin:0;color:${INK};font:15px/1.55 ${FONT};">${escapeHtml(layout.note.body).replace(/\n/g, "<br>")}</p></td></tr></table></td></tr>` : ""}
${(layout.extra || []).filter(Boolean).map((item) => `<tr><td style="padding:0 0 8px;color:${MUTED};font:13px/1.5 ${FONT};">${escapeHtml(item)}</td></tr>`).join("\n")}
<tr><td style="padding:12px 0 0;border-top:1px solid ${LINE};color:${MUTED};font:12px/1.6 ${FONT};">${escapeHtml(layout.footer)}</td></tr>
</table>
</td></tr></table>
</body></html>`;
  const text = [
    `${layout.eyebrow} · ${layout.heading}`,
    layout.sub || "",
    "",
    ...(layout.intro || []).flatMap((p) => [p, ""]),
    ...(layout.client ? textBlock("Client", layout.client) : []),
    ...(layout.facts ? textBlock(layout.factsTitle || "Quotation", layout.facts) : []),
    layout.sectionsTitle || "",
    "",
    ...sections.flatMap((section, index) => textBlock(`${index + 1}. ${section.title}`, section.rows)),
    ...(layout.note && layout.note.body ? [layout.note.title, layout.note.body, ""] : []),
    ...(layout.extra || []).filter(Boolean),
    ...layout.buttons.map((b) => `${b.label}: ${b.href.startsWith("mailto:") ? b.href.slice(7).split("?")[0] : b.href}`),
    "",
    layout.footer,
  ]
    .filter((line, index, all) => !(line === "" && all[index - 1] === ""))
    .join("\n");
  return { html, text };
}

/** Clients see their choices, not our internal reference codes. */
function forClient(sections: SpecSection[]): SpecSection[] {
  return sections.map((section) => ({ ...section, rows: section.rows.filter(([label]) => label !== "Ref") })).filter((section) => section.rows.length);
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || "there";
}

function clientRows(quote: QuoteMailInput): Array<[string, string]> {
  const phone = displayPhone(quote.phone);
  return [["Name", quote.full_name.trim() || "Client"], ["Email", quote.email], ...(phone ? [["Phone", phone] as [string, string]] : [])];
}

function staffButtons(quote: QuoteMailInput, reference: string): Button[] {
  const name = quote.full_name.trim() || "client";
  const digits = phoneDigits(quote.phone);
  return [
    { href: `mailto:${quote.email}?subject=${encodeURIComponent(`Your Custom Nation quote ${reference}`)}`, label: `Reply to ${firstName(name) === "there" ? "client" : firstName(name)}`, primary: true },
    ...(digits ? [{ href: `https://wa.me/${digits}`, label: "WhatsApp" }] : []),
    { href: OPERATIONS_URL, label: "Open in Operations" },
  ];
}

const STAFF_FOOTER = "Use the Reply button above to answer the client. Outlook’s own Reply goes to the sending mailbox, not the client.";
const CLIENT_FOOTER = `Questions? Email ${SALES_EMAIL} or WhatsApp ${SALES_PHONE}. Please don’t reply to this email; it comes from an unattended mailbox. Custom Nation (Pty) Ltd, Pretoria, South Africa.`;

/** To staff: a client asked for a quote. */
export function staffQuoteEmail(quote: QuoteMailInput, extra: string[] = []): QuoteMail {
  const reference = quoteReference(quote.id);
  const name = quote.full_name.trim() || "Client";
  const when = dateLabel(quote.created_at);
  const sections = quoteSections(quote);
  const { html, text } = renderLayout({
    eyebrow: "NEW QUOTE REQUEST",
    heading: `${reference} · ${name}`,
    sub: when ? `Received ${when}` : undefined,
    client: clientRows(quote),
    buttons: staffButtons(quote, reference),
    sectionsTitle: "ITEMS TO QUOTE",
    sections,
    note: { title: "CLIENT NOTE", body: quote.message.trim() },
    extra,
    footer: STAFF_FOOTER,
  });
  return { subject: `New quote request ${reference} from ${name}`, text, html, sections };
}

/** To staff: the client accepted their quotation. */
export function staffQuoteAcceptedEmail(quote: QuoteMailInput & { total_cents?: number }, extra: string[] = []): QuoteMail {
  const reference = quoteReference(quote.id);
  const name = quote.full_name.trim() || "Client";
  const sections = quoteSections(quote);
  const total = zar(quote.total_cents);
  const { html, text } = renderLayout({
    eyebrow: "QUOTE ACCEPTED",
    heading: `${reference} · ${name}`,
    sub: total ? `Accepted at ${total}` : undefined,
    intro: [`${name} accepted quotation ${reference}. Raise the invoice and start the order journey.`],
    client: clientRows(quote),
    buttons: staffButtons(quote, reference),
    sectionsTitle: "ITEMS ACCEPTED",
    sections,
    note: { title: "CLIENT NOTE", body: quote.message.trim() },
    extra,
    footer: STAFF_FOOTER,
  });
  return { subject: `Quote ${reference} accepted by ${name}`, text, html, sections };
}

/** To the client: we received your request. */
export function clientQuoteReceivedEmail(quote: QuoteMailInput): QuoteMail {
  const reference = quoteReference(quote.id);
  const sections = forClient(quoteSections(quote));
  const { html, text } = renderLayout({
    eyebrow: "QUOTE REQUEST RECEIVED",
    heading: `Reference ${reference}`,
    intro: [
      `Hi ${firstName(quote.full_name)},`,
      "Thank you, we’ve received your quote request. The team will price it and send the quotation to your client space, and we’ll email you as soon as it’s ready.",
    ],
    buttons: [{ href: ACCOUNT_URL, label: "Open my client space", primary: true }, { href: SALES_WHATSAPP, label: "WhatsApp us" }],
    sectionsTitle: "WHAT YOU ASKED US TO QUOTE",
    sections,
    note: { title: "YOUR NOTE", body: quote.message.trim() },
    footer: CLIENT_FOOTER,
  });
  return { subject: `We’ve received your quote request (${reference})`, text, html, sections };
}

function zar(cents?: number) {
  if (!cents || cents <= 0) return "";
  return `R ${(cents / 100).toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** To the client: your quotation is ready to review. One indicative total only; no price build-up. */
export function clientQuoteReadyEmail(quote: QuoteMailInput & { total_cents?: number }): QuoteMail {
  const reference = quoteReference(quote.id);
  const sections = forClient(quoteSections(quote));
  const total = zar(quote.total_cents);
  const { html, text } = renderLayout({
    eyebrow: "YOUR QUOTATION IS READY",
    heading: `Quotation ${reference}`,
    intro: [
      `Hi ${firstName(quote.full_name)},`,
      "Your quotation is ready. Review it and accept it in your client space. Nothing is ordered until you accept.",
    ],
    facts: [["Reference", reference], ...(total ? [["Total", total] as [string, string]] : [])],
    buttons: [{ href: ACCOUNT_URL, label: "Review and accept", primary: true }, { href: SALES_WHATSAPP, label: "WhatsApp us" }],
    sectionsTitle: "YOUR QUOTATION COVERS",
    sections,
    footer: CLIENT_FOOTER,
  });
  return { subject: `Your Custom Nation quotation ${reference} is ready`, text, html, sections };
}

/** Plain lines for the Slack #cn-quotes alert: client, then one line per item (no prices formula, no secrets). */
export function quoteSlackLines(quote: QuoteMailInput & { total_cents?: number }, maxItems = 12): string[] {
  const phone = displayPhone(quote.phone);
  const lines = [`Client: ${quote.full_name.trim() || "Client"} · ${quote.email}${phone ? ` · ${phone}` : ""}`];
  const total = zar(quote.total_cents);
  if (total) lines.push(`Amount: ${total}`);
  const sections = quoteSections(quote);
  for (const section of sections.slice(0, maxItems)) {
    const detail = section.rows.map(([label, value]) => `${label}: ${value}`).join(" · ");
    lines.push(`• ${section.title}${detail ? ` — ${detail}` : ""}`);
  }
  if (sections.length > maxItems) lines.push(`…and ${sections.length - maxItems} more`);
  const note = quote.message.trim();
  if (note) lines.push(`Client note: ${note.slice(0, 500)}`);
  return lines;
}
