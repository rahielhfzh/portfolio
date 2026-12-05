import yaml from "@rollup/plugin-yaml";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://rahielhfzh.github.io",
  base: "/portfolio",
  // Component styles keep the specificity they had in global.css.
  scopedStyleStrategy: "where",

  trailingSlash: "ignore",
  build: { format: "directory" },
  vite: {
    plugins: [yaml()],
    ssr: { external: ["@resvg/resvg-js"] },
  },
});
