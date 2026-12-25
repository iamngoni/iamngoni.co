import mdx from "@mdx-js/rollup";
import { defineConfig } from "@tanstack/react-start/config";
import { cloudflare } from "unenv";
import tsConfigPaths from "vite-tsconfig-paths";
import {
  markdownRehypePlugins,
  markdownRemarkPlugins,
} from "./app/lib/markdown";

function mdxWithoutRawImports() {
  const plugin = mdx({
    rehypePlugins: markdownRehypePlugins,
    remarkPlugins: markdownRemarkPlugins,
  });
  const transform = plugin.transform;

  return {
    ...plugin,
    transform(value: string, id: string) {
      if (id.includes("?raw")) return undefined;
      return transform(value, id);
    },
  };
}

export default defineConfig({
  vite: {
    plugins: [
      mdxWithoutRawImports(),
      tsConfigPaths({
        projects: ["./tsconfig.json"],
      }),
    ],
  },
  server: {
    preset: "cloudflare-pages",
    unenv: cloudflare,
    // Files are served straight from the edge, without starting the worker.
    // The old /poetry addresses are here too, because redirects in public/_redirects
    // only work for addresses that the worker does not answer.
    cloudflare: {
      pages: {
        routes: {
          exclude: [
            "/_build/*",
            "/assets/*",
            "/apps/*",
            "/images/*",
            "/fonts/*",
            "/poetry",
            "/poetry/*",
          ],
        },
      },
    },
  },
});
