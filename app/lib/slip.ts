//
//  iamngoni.dev
//  slip.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Where the small slip of paper goes that says what is pointed at: next to it, never over it, and
 * always on the page.
 */
import type { Box } from "~/pencil/shape";

/** How far it keeps away: from what it lies above or below, and from what it lies beside. */
const ABOVE = 14;
const BESIDE = 40;

/** Puts a length back between two edges. When it is too long for them, it begins at the first one. */
const between = (from: number, long: number, low: number, high: number) =>
  Math.max(low, Math.min(from, high - long));

/**
 * The upper left corner of the slip. `spot` is what it belongs to and `page` what can be seen of the
 * page, both measured from the upper left corner of the drawing. With `beside` it lies to the left,
 * about as high as the spot's upper edge and clear of its foot, but never on what stands before the
 * drawing: then it lies to the right. When there is no room above or below the spot it covers some of it,
 * because it has to be seen.
 */
export function slipAt(
  spot: Box,
  [width, height]: readonly [number, number],
  page: Box,
  beside = false,
): [number, number] {
  const [x0, y0, x1, y1] = spot;
  const [left, top, right, bottom] = page;
  if (beside) {
    const x = x0 - BESIDE - width;
    const y = between(Math.min(y0 - 24, y1 - ABOVE - height), height, top, bottom);
    return [x >= Math.max(0, left) ? x : between(x1 + BESIDE, width, left, right), y];
  }
  const above = y0 - ABOVE - height;
  return [between((x0 + x1 - width) / 2, width, left, right), between(above >= top ? above : y1 + ABOVE, height, top, bottom)];
}
