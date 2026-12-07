import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";
// @ts-expect-error JS plugin alongside the TS vite config
import { grokPwaPlugin } from "./scripts/grok-pwa-plugin.mjs";
import { staffAccessPlugin } from "./scripts/staff-access.mjs";
import { cmsApiPlugin } from "./scripts/cms-api-plugin.mjs";

// Local editing stays on loopback; dev:sandbox opts into the original sandbox contract.
export default defineConfig(({ command, isPreview }) => ({
  server: {
    host: "127.0.0.1",
    port: 8080,
    strictPort: true,
  },
  preview: {
    host: "127.0.0.1",
    port: 8081,
    strictPort: true,
  },
  resolve: { tsconfigPaths: true },
  // One id per build. The Worker keys its cached HTML on it, so a new deploy never
  // serves page HTML that points at the previous build's CSS/JS files.
  define: { __CN_BUILD_ID__: JSON.stringify(process.env.GITHUB_SHA || Date.now().toString(36)) },
  // D1-backed server functions execute in the Cloudflare runtime.
  build: { rolldownOptions: { external: ["cloudflare:workers"] } },
  ssr: { external: ["cloudflare:workers"] },
  // The store is hidden while it is built (STAFF_PREVIEW_ONLY). The main browser bundle has to
  // know the lazy store chunks' file names, so give them neutral names: no "store" in public source.
  environments: {
    client: {
      build: {
        rolldownOptions: {
          output: {
            chunkFileNames: (chunk: { name: string }) => (/^store/i.test(chunk.name) ? "assets/s-[hash].js" : "assets/[name]-[hash].js"),
            assetFileNames: (asset: { names?: string[] }) => (asset.names?.some((name) => /^store/i.test(name)) ? "assets/s-[hash][extname]" : "assets/[name]-[hash][extname]"),
          },
        },
      },
    },
  },
  optimizeDeps: { exclude: ["cloudflare:workers"] },
  plugins: [
    staffAccessPlugin(),
    cmsApiPlugin(),
    // PWA head + ?install=1 tutorial page; runs before Start/Nitro.
    grokPwaPlugin(),
    tailwindcss(),
    tanstackStart(),
    ...(command === "build" || isPreview
      ? [
          nitro({
            preset: "cloudflare_module",
            cloudflare: { deployConfig: true, nodeCompat: true },
            // Auto-registers server/middleware/* (the PWA install page +
            // manifest + head-tag middleware). Nitro v3 defaults serverDir to
            // false, so removing this silently unwires /?install=1 on deploys.
            serverDir: "./server",
          }),
        ]
      : []),
    viteReact(),
  ],
}));
