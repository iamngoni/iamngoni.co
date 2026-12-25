//
//  iamngoni.dev
//  app.config.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** How the site is built, and which addresses Cloudflare answers without starting the worker. */
import mdx from "@mdx-js/rollup";
import { defineConfig } from "@tanstack/react-start/config";
import { cloudflare } from "unenv";
import tsConfigPaths from "vite-tsconfig-paths";
import { markdown } from "./app/lib/markdown";

/** The posts are also read as plain text, to count their words. */
function mdxWithoutRawImports() {
  const plugin = mdx(markdown);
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
            "/share/*",
            "/poetry",
            "/poetry/*",
          ],
        },
      },
    },
  },
});
