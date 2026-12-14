import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { vexoraDevApi } from "./server/dev-plugin.ts";

// `envDir: false` keeps all .env files strictly on the server side so Vite never injects env secrets into client bundles.
// `vexoraDevApi` loads server/.env* inside Node only and mounts /api/contact, /api/newsletter, sitemap.xml and robots.txt.
export default defineConfig({
  envDir: false,
  plugins: [react(), tailwindcss(), vexoraDevApi()],
  build: { target: "es2022", chunkSizeWarningLimit: 600 },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    restoreMocks: true,
    // Server tests run on Node's own test runner (`npm run test:server`).
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
