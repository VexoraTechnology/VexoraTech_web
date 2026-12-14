import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { vexoraDevApi } from "./server/dev-plugin.ts";

// `vexoraDevApi` mounts the same POST /api/contact handler that `npm start` uses (plus sitemap.xml, robots.txt and a mock
// /api/newsletter), so the real submit path works in `npm run dev` without running a second process.
export default defineConfig({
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
