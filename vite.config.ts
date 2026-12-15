import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import pkg from "./package.json" with { type: "json" };
import { apiDev } from "./build/api-dev";
import { prerender } from "./build/prerender";

export default defineConfig({
  plugins: [react(), prerender(), apiDev()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    target: "es2022",
    cssCodeSplit: true,
    // three.js (~130 KB gzip) is lazy-loaded after first paint.
    chunkSizeWarningLimit: 560,
    rollupOptions: {
      output: {
        // three.js only loads with the hero scene; keep it out of the first paint.
        manualChunks: (id) => {
          if (id.includes("node_modules/three")) return "three";
          if (id.includes("node_modules/gsap") || id.includes("node_modules/lenis")) return "motion";
          if (id.includes("node_modules/react") || id.includes("node_modules/scheduler")) return "react";
          return undefined;
        },
      },
    },
  },
});
