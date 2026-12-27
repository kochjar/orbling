import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  resolve: {
    alias: [
      { find: "@", replacement: path.resolve(import.meta.dirname, "./src") },
      ...(mode === "lib"
        ? []
        : [{ find: /^\.\/open$/, replacement: path.resolve(import.meta.dirname, "./src/orbling/engine/vgpu/open.ts") }]),
    ],
  },
  build:
    mode === "lib"
      ? {
          copyPublicDir: false,
          lib: { entry: "src/orbling/index.ts", formats: ["es"], fileName: "orbling", cssFileName: "orbling" },
          rollupOptions: { external: ["react", "react-dom", "react/jsx-runtime", "@paper-design/shaders"] },
        }
      : { outDir: "site" },
}));
