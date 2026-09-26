/**
 * Human gate for Custom Nation Books.
 * Marking a quote quoted, or receiving a site submit, must never queue or create
 * a Sales quotation. Staff do that only with Send → Books (`send-to-odoo`).
 * Steps 5–6 (customer accept → invoice) stay with the CRM teammate.
 */

/** Hard-off. A stored settings flag cannot turn this on. */
export function booksAutoQueueEnabled() {
  return false;
}

const BLOCKED_HOST = /\.odoo\.com|workers\.dev|-odoo-/i;

/**
 * Sale order id only. Never a back-office or workers host.
 * @param {unknown} saleOrderId
 * @returns {string}
 */
export function publicSaleOrderNotice(saleOrderId) {
  const id = Number(saleOrderId);
  if (!Number.isInteger(id) || id <= 0) return "Sales quotation saved.";
  return `Sales quotation ${id}`;
}

/** @param {unknown} value */
export function textHasBlockedHost(value) {
  return BLOCKED_HOST.test(String(value ?? ""));
}

/**
 * Drop accidental back-office hosts before a payload leaves the server.
 * @param {unknown} value
 */
export function scrubPublicPayload(value) {
  const text = JSON.stringify(value);
  if (!text || !BLOCKED_HOST.test(text)) return value;
  const cleaned = text
    .replace(/https?:\/\/[^\s"']*odoo\.com[^\s"']*/gi, "")
    .replace(/https?:\/\/[^\s"']*workers\.dev[^\s"']*/gi, "")
    .replace(/[^\s"']*-odoo-[^\s"']*/gi, "");
  return JSON.parse(cleaned);
}
