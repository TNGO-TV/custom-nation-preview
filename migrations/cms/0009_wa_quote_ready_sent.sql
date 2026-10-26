-- Once-per-quote stamp for WhatsApp quote-ready (cn_quote_ready).
-- Feature stays off until WHATSAPP_QUOTE_TEMPLATE is set on the Worker.
CREATE TABLE IF NOT EXISTS cn_wa_quote_ready_sent (
  quote_id TEXT PRIMARY KEY,
  wa_quote_ready_sent_at TEXT
);
