//
//  iamngoni.dev
//  typescript.mjs
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Lets Node run the site's own modules in tests and scripts: `node --import ./scripts/typescript.mjs`.
 * Node reads TypeScript by itself, but it wants full file names and a note on every JSON import. It also
 * knows nothing of `import.meta.glob`, with which Vite collects the posts and poems while it builds.
 */
import { readdirSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = new URL("../", import.meta.url);
const app = pathToFileURL(`${fileURLToPath(new URL("app", root))}/`).href;

/** The texts of a folder by their paths, as Vite gives them for "/content/blog/*.mdx" and `query: "?raw"`. */
globalThis.textsLike = (pattern, { eager, query } = {}) => {
  const [, folder, ending] = pattern.match(/^\/([\w/-]+\/)\*(\.\w+)$/) ?? [];
  if (!folder || !eager || query !== "?raw") throw new Error(`Only whole texts can be read here, not ${pattern}`);
  const names = readdirSync(new URL(folder, root)).filter((name) => name.endsWith(ending));
  return Object.fromEntries(names.map((name) => [`/${folder}${name}`, readFileSync(new URL(folder + name, root), "utf8")]));
};

registerHooks({
  resolve(specifier, context, next) {
    const name = specifier.startsWith("~/") ? new URL(specifier.slice(2), app).href : specifier;
    if (name.endsWith(".json")) {
      return { ...next(name, { ...context, importAttributes: { type: "json" } }), importAttributes: { type: "json" } };
    }
    try {
      return next(name, context);
    } catch (error) {
      if (!/^(\.|\/|file:)/.test(name)) throw error;
      return next(`${name}.ts`, context);
    }
  },
  load(url, context, next) {
    const module = next(url, context);
    if (!url.startsWith(app) || !String(module.source).includes("import.meta.glob")) return module;
    return { ...module, source: `import.meta.glob = globalThis.textsLike; ${module.source}` };
  },
});
