import { resolve } from "node:path";
import { defineConfig } from "vite";

// One HTML entry per demo, so each one builds to its own page.
const page = (path) => resolve(import.meta.dirname, path);

export default defineConfig({
  build: {
    // three.js alone is about 540 kB before gzip; the 3D demo needs it.
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      input: {
        index: page("index.html"),
        notFound: page("404.html"),
        coffeeOrigins: page("demos/coffee-origins/index.html"),
        pourOver: page("demos/pour-over/index.html"),
        festivalType: page("demos/festival-type/index.html"),
        pageTransitions: page("demos/page-transitions/index.html"),
        magneticHero: page("demos/magnetic-hero/index.html"),
      },
    },
  },
});
