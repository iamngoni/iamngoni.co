//
//  iamngoni.dev
//  measure.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * What a page has to know about a drawing before it is drawn: how much room it takes, where its parts
 * are, and when they are finished. Nothing here holds a pencil, so none of the drawing travels along.
 */
import { clamp } from "./field";
import { Random } from "./random";
import type { Box } from "./shape";

// ---- What is built by scrolling

/** How much of a thing has been built when its upper edge is this far down the window, as a share of it. */
export const builtAt = (down: number, [begins, ends]: readonly [number, number]) =>
  clamp((begins - down) / (begins - ends));

// ---- A year of a project as a band of chevrons

/** How wide one week is before the band is made to fit its place. */
export const WEEK = 16.8;
/** How high a week with this many commits stands. */
export const toothHeight = (commits: number) => 6.5 + 2.86 * Math.sqrt(commits);

// ---- A post as a tower

export interface TowerPlan {
  /** Its middle, the ground it stands on, how high it is and half its width at the foot. */
  x: number;
  ground: number;
  high: number;
  base: number;
  courses: number;
  /** The courses that carry a band of zigzag. */
  marks: readonly number[];
}

export const radiusAt = ({ high, base }: TowerPlan, z: number) =>
  base * (1 - 0.5 * Math.pow(clamp(z / high, 0, 1.2), 1.15));

/** The share of the time that a tower takes before its first stone, and for all of its stones. */
export const RISE = [0.1, 0.74] as const;
/** When the stones at this height are laid. */
export const risenAt = ({ high }: TowerPlan, z: number) => RISE[0] + (RISE[1] * z) / high;
/** When everything up to a course is finished. */
export const doneAt = (courses: number, of: number) =>
  courses >= of ? 1 : RISE[0] + (RISE[1] * courses) / of + 0.012;

// ---- A poem as a wall: one stone for each line, as long as the line is, the first line at the foot

export interface PoemLayout {
  /** For every line its stone: left, top, right, bottom. The ground lies at `height`. */
  stones: Box[];
  width: number;
  height: number;
}

export interface PoemMeasure {
  /** The size of a stone for a line of `chars` letters. */
  long: number;
  high: number;
  chars?: number;
  /** The whole wall gets exactly this wide. */
  wide?: number;
  /** How much wider than high it is when `wide` is left out. */
  shape?: number;
}

/** `lengths` has the number of letters of every line. */
export function layPoem(lengths: readonly number[], measure: PoemMeasure): PoemLayout {
  const { long, high, chars = 26, wide, shape = 2.2 } = measure;
  const random = new Random(lengths.length + 7);
  let widths = lengths.map(
    (n) => long * clamp(Math.max(4, n) / chars, 0.42, 2.3) * random.uniform(0.94, 1.06),
  );
  let sum = widths.reduce((a, b) => a + b, 0);
  let row = wide ? wide / 1.1 : Math.sqrt(sum * high * shape);
  const rows = Math.max(2, Math.round(sum / row));
  if (wide) {
    widths = widths.map((w) => (w * row * rows) / sum);
    sum = row * rows;
  }
  row = sum / rows;

  const stones: Box[] = [];
  // Walls without mortar are wider at the foot
  const share = (c: number) => 1.1 - (0.2 * c) / Math.max(rows - 1, 1);
  let next = 0;
  for (let c = 0; c < rows && next < widths.length; c++) {
    const first = next;
    let have = 0;
    while (next < widths.length && (have + widths[next] * 0.5 < row * share(c) || c === rows - 1)) {
      have += widths[next];
      next += 1;
    }
    if (next === first) continue;
    const span = c < rows - 1 && next < widths.length ? row * share(c) : Math.min(row * share(c), have);
    let x = (row * (share(0) - share(c))) / 2 + (c ? random.normal(0, long * 0.05) : 0);
    const y = (rows - c) * high;
    for (let i = first; i < next; i++) {
      const w = (widths[i] / have) * span;
      stones.push([x + 0.4, y - high * random.uniform(0.95, 1.02), x + w - 0.4, y]);
      x += w;
    }
  }
  return { stones, width: row * share(0), height: rows * high };
}

/** The same with smaller stones, when the wall would get higher than `most`. */
export function fitPoem(lengths: readonly number[], measure: PoemMeasure, most: number) {
  let fitting = measure;
  let layout = layPoem(lengths, fitting);
  while (layout.height > most) {
    const by = Math.min(0.97, Math.sqrt(most / layout.height));
    fitting = { ...fitting, long: fitting.long * by, high: fitting.high * by };
    layout = layPoem(lengths, fitting);
  }
  return { ...layout, measure: fitting };
}

/** When the stone of a line is finished on the poem's own page. */
export const lineDoneAt = (line: number, lines: number) => (line + 1) / lines;
