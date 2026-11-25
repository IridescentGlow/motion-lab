import { resolve } from "node:path";
import { defineConfig } from "vite";

// One HTML entry per demo, so each one builds to its own page.
const page = (path) => resolve(import.meta.dirname, path);

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        index: page("index.html"),
        coffeeOrigins: page("demos/coffee-origins/index.html"),
      },
    },
  },
});
