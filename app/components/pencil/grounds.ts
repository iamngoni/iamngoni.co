//
//  iamngoni.dev
//  grounds.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Finds the ground under things that stand in rows, however many fit into one on this screen. */
import type { Place } from "~/pencil/stage";

export interface Ground {
  y: number;
  /** The left edge of the first thing that stands on it, and the right edge of the last. */
  from: number;
  to: number;
}

/** Things stand on the lower edge of elements with `data-ground` (see `Art`). */
export function groundsIn({ element, boxOf }: Place): Ground[] {
  const rows = new Map<number, Ground>();
  for (const thing of element.querySelectorAll("[data-ground]")) {
    const [from, , to, y] = boxOf(thing);
    const row = rows.get(Math.round(y));
    if (row) {
      row.from = Math.min(row.from, from);
      row.to = Math.max(row.to, to);
    } else {
      rows.set(Math.round(y), { y, from, to });
    }
  }
  return [...rows.values()];
}
