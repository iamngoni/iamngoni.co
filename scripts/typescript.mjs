//
//  iamngoni.dev
//  typescript.mjs
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Lets Node run the site's own modules in tests and scripts: `node --import ./scripts/typescript.mjs`.
 * Node reads TypeScript by itself, but it wants full file names and a note on every JSON import.
 */
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const app = pathToFileURL(`${fileURLToPath(new URL("../app", import.meta.url))}/`).href;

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
});
