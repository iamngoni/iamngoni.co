//
//  iamngoni.dev
//  bodies.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The texts of the posts as components. Each is a file of its own and only comes when it is read. */
import type { ComponentType } from "react";

export type Body = ComponentType<{ components?: Record<string, unknown> }>;

const files = import.meta.glob<Body>("/content/blog/*.mdx", { import: "default" });
const ready = new Map<string, Body>();
const asked = new Map<string, Promise<Body>>();

/** The one that is here already. */
export const bodyOf = (path: string) => ready.get(path);

/** Always the same promise for the same post. When it fails, the next call tries again. */
export function loadBody(path: string): Promise<Body> {
  let body = asked.get(path);
  if (!body) {
    const load = files[path];
    if (!load) return Promise.reject(new Error(`There is no post at ${path}`));
    body = load().then(
      (found) => {
        ready.set(path, found);
        return found;
      },
      (error: unknown) => {
        asked.delete(path);
        throw error;
      },
    );
    asked.set(path, body);
  }
  return body;
}
