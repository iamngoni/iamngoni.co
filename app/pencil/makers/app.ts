//
//  iamngoni.dev
//  app.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The first screen of an app before it runs: its edges as thin lines, then its dark parts in long
 * slanting strokes, from the top down. Measured in pixels of the traced picture.
 */
import type { Field } from "../field";
import { drawLines, readMap, toneOf, type PictureFile } from "../picture";
import type { Sheet } from "../sheet";

/** Angle, where it begins, how soon it is as dark as it gets, how dark, and the gap. */
const PASSES = [
  [-56, 0.16, 0.8, 0.36, 3.7],
  [-36, 0.52, 0.5, 0.4, 3.8],
  [-68, 0.74, 0.3, 0.5, 3.7],
] as const;

/** Nothing is shaded in the four corners, where the screen is round. */
const roundOff =
  (tone: Field, width: number, height: number, radius: number): Field =>
  (x, y) => {
    const dx = Math.max(radius - x, x - width + radius, 0);
    const dy = Math.max(radius - y, y - height + radius, 0);
    return dx * dx + dy * dy > radius * radius ? 0 : tone(x, y);
  };

/** `scale` says how big it will be on the page: a small screen gets fewer strokes, not thinner ones. */
export function drawApp(sheet: Sheet, file: PictureFile, scale: number, radius: number): void {
  const { cell } = file;
  const width = file.width * cell;
  const height = file.height * cell;
  const unit = 1 / scale;
  const map = readMap(file.dark, file.width, file.height);
  const tone = roundOff(toneOf(map, file.width, file.height, cell), width, height, radius * unit);
  drawLines(sheet, file, unit);
  for (const [angle, above, span, most, gap] of PASSES) {
    sheet.shade(tone, {
      angle,
      gap: gap * unit,
      above,
      span,
      most,
      width: 1.6 * unit,
      box: [unit, unit, width - unit, height - unit],
      reach: [14 * unit, 44 * unit],
      when: (_x, y) => 0.5 + (0.48 * y) / height,
      lasts: 0.006,
      bow: 0.7 * unit,
    });
  }
}
