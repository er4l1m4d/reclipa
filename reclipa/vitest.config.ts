import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    environmentOptions: { jsdom: { url: "http://localhost/" } },
    setupFiles: ["./test/setup.ts"],
  },
});
