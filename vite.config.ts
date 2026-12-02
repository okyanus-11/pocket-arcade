import { defineConfig } from "vitest/config";

export default defineConfig({
  base: process.env.VITE_BASE_PATH || "/",
  build: { target: "es2022", manifest: true },
  test: { environment: "jsdom", environmentOptions: { jsdom: { url: "http://localhost/" } }, include: ["tests/**/*.test.ts"] }
});