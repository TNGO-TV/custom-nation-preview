import { env } from "cloudflare:workers";
/** Runtime secrets stay on the server and are never part of loader data. */
export function staffEnvironment() {
  return {
    NODE_ENV: "production",
    CUSTOM_NATION_PUBLIC_ORIGIN: env.CUSTOM_NATION_PUBLIC_ORIGIN,
    CUSTOM_NATION_GOOGLE_CALLBACK_PATH: env.CUSTOM_NATION_GOOGLE_CALLBACK_PATH,
    AUTH_SECRET: env.AUTH_SECRET,
    CUSTOM_NATION_ADMIN_EMAILS: env.CUSTOM_NATION_ADMIN_EMAILS,
    GOOGLE_CLIENT_ID: env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: env.GOOGLE_CLIENT_SECRET,
  };
}
