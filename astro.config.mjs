import yaml from "@rollup/plugin-yaml";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://rahielhfzh.github.io",
  base: "/portfolio",

  trailingSlash: "ignore",
  build: { format: "directory" },
  vite: {
    plugins: [yaml()],
    ssr: { external: ["@resvg/resvg-js"] },
  },
});
