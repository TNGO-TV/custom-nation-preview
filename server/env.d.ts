/** Build id injected by vite.config.ts `define`. */
declare const __CN_BUILD_ID__: string;

declare namespace Cloudflare {
  interface Env {
    AUTH_SECRET?: string;
    CUSTOM_NATION_ADMIN_EMAILS?: string;
    GOOGLE_CLIENT_ID?: string;
    GOOGLE_CLIENT_SECRET?: string;
    /** Slack incoming webhook URL for #cn-quotes. Never log, return or commit this value. */
    CN_SLACK_QUOTES_WEBHOOK?: string;
    /** Hostinger Agentic Mail bearer token. Never log or commit. */
    HOSTINGER_AGENTIC_EMAIL_API_KEY?: string;
    /** Mailbox resource id from GET /api/v1/me (not the address). */
    HOSTINGER_MAILBOX_RESOURCE_ID?: string;
    /** Notion internal integration token for the News importer. Never log or return this value. */
    NOTION_TOKEN?: string;
    /** Optional override of the Custom Nation Articles database id. */
    NOTION_CN_ARTICLES_DATABASE?: string;
    /** Trigger → Store settings → Orders from your own website. Never log or return this value. */
    TRIGGER_STORE_KEY?: string;
    /** RIG (Tervory AI) search host; defaults to https://rig.tervory.com. */
    RIG_URL?: string;
    /** RIG public shop key for Custom Nation (a shop identifier, not a secret). */
    RIG_PUBLIC_KEY?: string;
    // QBO_* secrets may still exist on the Worker until deleted in the dashboard.
  }
}