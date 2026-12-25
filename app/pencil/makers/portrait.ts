//
//  iamngoni.dev
//  portrait.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The portrait: blue guide lines first, then the features as lines, the hair as short curls, and the
 * shade in long slanting strokes, again and across where it is darker. Measured in pixels of the photo.
 */
import { clamp, type Field } from "../field";
import { drawLines, readMap, toneOf, type PictureFile } from "../picture";
import type { Sheet } from "../sheet";

export interface PortraitFile extends PictureFile {
  hair: string;
  /** How many curls there are. */
  hairs: number;
}

/** Angle, gap, width, where it begins, how soon it is as dark as it gets, how dark, reach and bow. */
const PASSES = [
  [-54, 3.3, 1.75, 0.1, 0.55, 0.42, 34, 100, 2.2],
  [-50, 3.2, 1.7, 0.3, 0.5, 0.46, 26, 80, 1.8],
  [-58, 3.1, 1.65, 0.44, 0.4, 0.5, 20, 60, 1.5],
  [-30, 3.1, 1.55, 0.56, 0.34, 0.52, 14, 44, 1.2],
  [-52, 2.8, 1.6, 0.66, 0.3, 0.7, 14, 40, 1.2],
  [-68, 2.6, 1.6, 0.78, 0.2, 0.86, 10, 30, 1],
] as const;

/** `scale` says how big it will be on the page: a small portrait gets fewer strokes, not thinner ones. */
export function drawPortrait(sheet: Sheet, file: PortraitFile, scale: number): void {
  const { width, height, cell } = file;
  const unit = 1 / scale;
  const dark = toneOf(readMap(file.dark, width, height), width, height, cell);
  drawLines(sheet, file, unit);
  drawCurls(sheet, file, dark, unit);
  PASSES.forEach(([angle, gap, thick, above, span, most, short, long, bow], n) => {
    const first = 0.46 + 0.075 * n;
    sheet.shade(dark, {
      angle,
      gap: gap * unit,
      above,
      span,
      most,
      width: thick * unit,
      box: [0, 240, width * cell, 1270],
      reach: [short * unit * 0.7, long * unit * 0.7],
      when: (x, y) => first + 0.16 * clamp((x - 400) / 900 + (y - 260) / 1500),
      lasts: 0.003,
      wobble: 0.5,
      bow,
    });
  });
}

function drawCurls(sheet: Sheet, { hair, hairs, width, height, cell }: PortraitFile, dark: Field, unit: number): void {
  const random = sheet.random;
  const map = readMap(hair, width, height);
  const thick = toneOf(map, width, height, cell);
  // Where there is more hair, a curl is more likely
  const sums = new Uint32Array(map.length);
  let all = 0;
  for (let i = 0; i < map.length; i++) sums[i] = all += map[i];
  for (let k = 0; k < hairs; k++) {
    const wanted = random.uniform(0, all);
    let low = 0;
    let high = sums.length - 1;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (sums[middle] > wanted) high = middle;
      else low = middle + 1;
    }
    const x = ((low % width) + random.next()) * cell;
    const y = (Math.floor(low / width) + random.next()) * cell;
    const long = random.uniform(5, 11) * unit * 0.62;
    const turn = random.uniform(0, Math.PI * 2);
    const curl = random.sign() * random.uniform(1.2, 3.4);
    const way: number[] = [];
    for (let i = 0; i < 7; i++) {
      const t = i / 6 - 0.5;
      way.push(x + Math.cos(turn + curl * t) * t * long, y + Math.sin(turn + curl * t) * t * long);
    }
    sheet.line(way, {
      width: 1.15 * unit,
      press: clamp(0.22 + 0.58 * thick(x, y) * dark(x, y)) * random.uniform(0.7, 1.1),
      wobble: 0.3,
      rise: 0.15,
      fall: 0.3,
      least: 0.35,
      step: 2.2,
      at: 0.34 + 0.16 * clamp((x - 400) / 420) + random.uniform(0, 0.02),
      lasts: 0.002,
    });
  }
}
