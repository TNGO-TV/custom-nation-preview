declare namespace Cloudflare {
  interface Env {
    AUTH_SECRET?: string;
    CUSTOM_NATION_ADMIN_EMAILS?: string;
    GOOGLE_CLIENT_ID?: string;
    GOOGLE_CLIENT_SECRET?: string;
    /** Worker secret. Custom Nation company 2 only. Never expose to the browser. */
    CN_ODOO_API_KEY?: string;
    // QBO_* secrets may still exist on the Worker until deleted in the dashboard.
  }
}