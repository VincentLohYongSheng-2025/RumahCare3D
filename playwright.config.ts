import { defineConfig } from "@playwright/test";

const shared = process.env.RUMAH_E2E_MODE === "supabase";
const port = Number(process.env.RUMAH_E2E_PORT ?? 4173);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./e2e",
  testMatch: shared ? "shared.spec.ts" : "chores.spec.ts",
  use: {
    baseURL,
    channel: process.env.RUMAH_CHROME_CHANNEL || undefined,
    launchOptions: {
      args: [
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
      ],
    },
    screenshot: "only-on-failure",
  },
  webServer: {
    command: shared
      ? `npm run preview -- --outDir dist-supabase --host 127.0.0.1 --port ${port} --strictPort`
      : `npm run preview -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
  },
});
