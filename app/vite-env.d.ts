//
//  iamngoni.dev
//  vite-env.d.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** What Vite adds to the language: files found by a pattern, and files imported as an address or as a page. */
interface GlobOptions {
  import?: string;
  query?: string | Record<string, string | boolean>;
}

interface ImportMeta {
  /** All of them at once, or each one only when it is asked for. */
  glob<T = unknown>(pattern: string, options: GlobOptions & { eager: true }): Record<string, T>;
  glob<T = unknown>(pattern: string, options?: GlobOptions & { eager?: false }): Record<string, () => Promise<T>>;
}

declare module "*?url" {
  const address: string;
  export default address;
}

declare module "*.mdx" {
  import type { ComponentType } from "react";

  const Component: ComponentType;
  export default Component;
}
