//
//  iamngoni.dev
//  wide.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Whether the window is at least this wide. Layout belongs in CSS; this is for what the pencil draws. */
import { useSyncExternalStore } from "react";

export function useWide(width: number): boolean {
  return useSyncExternalStore(
    (changed) => {
      const query = matchMedia(`(min-width: ${width}px)`);
      query.addEventListener("change", changed);
      return () => query.removeEventListener("change", changed);
    },
    () => matchMedia(`(min-width: ${width}px)`).matches,
    () => true,
  );
}
