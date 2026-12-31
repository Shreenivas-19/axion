import { defineConfig } from "vite";
export default defineConfig({
  root: "app",
  base: "./",
  server: { fs: { allow: [".."] } },
  build: {
    outDir: "../docs",
    emptyOutDir: true,
    modulePreload: false,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1450,
  },
});
