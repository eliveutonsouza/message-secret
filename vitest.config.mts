import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const fromRoot = (path: string) =>
  fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@/emails": fromRoot("./emails"),
      "@": fromRoot("./src"),
      // O pacote só existe dentro do bundler do Next
      "server-only": fromRoot("./tests/unit/server-only.ts"),
    },
  },
  test: {
    include: ["tests/unit/**/*.test.{ts,tsx}"],
    clearMocks: true,
  },
});
