declare namespace Cloudflare {
  interface Env {
    AUTH_SECRET?: string;
    CUSTOM_NATION_ADMIN_EMAILS?: string;
    GOOGLE_CLIENT_ID?: string;
    GOOGLE_CLIENT_SECRET?: string;
    /** Private Custom Nation company-2 JSON/2 key. Never log or return this value. */
    CN_ODOO_API_KEY?: string;
    // QBO_* secrets may still exist on the Worker until deleted in the dashboard.
  }
}