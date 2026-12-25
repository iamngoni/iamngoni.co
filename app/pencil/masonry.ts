//
//  iamngoni.dev
//  masonry.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Stones seen straight from the front. The pages lay them out with real text; this module only draws
 * the stone around a name, rows of small ones, and the blue that shows what is pointed at.
 */
import { BLUE, GREY, type Lead } from "./leads";
import type { Random } from "./random";
import { both, box, either, outline, without, type Box, type Shape } from "./shape";
import type { Sheet } from "./sheet";
import { drawStones, ring, stone, Stones, type StoneStyle } from "./stones";

/**
 * The outline of one dressed stone: nearly square, its corners a little round, no edge quite straight.
 * Gives x, y, x, y and so on.
 */
export function rim(random: Random, [x0, y0, x1, y1]: Box, rough = 1): number[] {
  const w = x1 - x0;
  const h = y1 - y0;
  const calm = Math.min(1, h / 34);
  const j = (size: number) => random.normal(0, size * rough * calm);
  // Very big stones do not get bigger corners
  const c = () => Math.min(w, h, 150) * random.uniform(0.07, 0.16);
  const [c0, c1, c2, c3] = [c(), c(), c(), c()];
  const corners: readonly (readonly [number, number])[] = [
    [x0 + c0, y0 + j(0.9)],
    [x1 - c1, y0 + j(1.1)],
    [x1 + j(0.7), y0 + c1],
    [x1 + j(0.9), y1 - c2],
    [x1 - c2, y1 + j(0.9)],
    [x0 + c3, y1 + j(1.1)],
    [x0 + j(0.7), y1 - c3],
    [x0 + j(0.9), y0 + c0],
  ];
  const out: number[] = [];
  for (let i = 0; i < 8; i++) {
    const [ax, ay] = corners[i];
    const [bx, by] = corners[(i + 1) % 8];
    const dx = bx - ax;
    const dy = by - ay;
    const length = Math.hypot(dx, dy) || 1;
    const corner = i % 2 === 1;
    const n = corner ? 1 : Math.max(1, Math.floor(length / 28));
    for (let k = 0; k < n; k++) {
      const off = k ? j(0.55) / length : 0;
      out.push(ax + (dx * k) / n - dy * off, ay + (dy * k) / n + dx * off);
    }
    if (corner) out.push((ax + bx) / 2 + dy * 0.16, (ay + by) / 2 - dx * 0.16);
  }
  return out;
}

export interface SlabStyle {
  at?: number;
  lasts?: number;
  ink?: number;
  /** From light to dark granite, 0 to 1. */
  tone?: number;
  lead?: Lead;
  /** Where its name stands. No shading goes there, */
  words?: Box;
  /** unless the whole face is dark: then light strokes lie under the name as well. */
  full?: boolean;
  rough?: number;
  width?: number;
}

const grow = ([x0, y0, x1, y1]: Box, by: number): Box => [x0 - by, y0 - by, x1 + by, y1 + by];
const boxOf = (b: Box) => box(b[0], b[1], b[2], b[3]);

/** A big stone, heavy below and on its left, with room for a name. */
export function slab(sheet: Sheet, place: Box, style: SlabStyle = {}): void {
  const { at = 0.5, lasts = 0.02, ink = 1, tone = 0.3, lead = GREY, words, full, rough = 1, width = 1.35 } = style;
  const random = sheet.random;
  const [x0, y0, x1, y1] = place;
  const w = x1 - x0;
  const h = y1 - y0;
  const first = sheet.length;
  const edge = rim(random, place, rough);
  const closed = [...edge, edge[0], edge[1]];
  const m = closed.length / 2;

  for (let i = 0; i < m - 1; ) {
    const k = random.integer(3, 7);
    const part = closed.slice(2 * i, 2 * (i + k + 1));
    let cx = 0;
    let cy = 0;
    for (let p = 0; p < part.length; p += 2) {
      cx += part[p];
      cy += part[p + 1];
    }
    cx /= part.length / 2;
    cy /= part.length / 2;
    const dark = 0.5 + ((cy - y0) / h > 0.72 ? 0.34 : 0) + ((cx - x0) / w < 0.08 ? 0.22 : 0);
    const time = at + (lasts * i) / m;
    sheet.line(part, {
      width: width * (0.85 + 0.4 * (dark - 0.5)),
      press: ink * dark * random.uniform(0.86, 1.1),
      wobble: 0.45,
      over: 1.2,
      rise: 0.08,
      fall: 0.16,
      least: 0.4,
      step: 4,
      at: time,
      lasts: lasts * 0.3,
    });
    if (random.next() < 0.3) {
      const ox = random.normal(0, 0.8);
      const oy = random.normal(0, 0.8);
      sheet.line(
        part.map((v, p) => v + (p % 2 ? oy : ox)),
        {
          width: width * 0.75,
          press: ink * dark * 0.45,
          wobble: 0.8,
          rise: 0.15,
          step: 5,
          at: time,
          lasts: lasts * 0.3,
        },
      );
    }
    i += k;
  }

  const face = outline(edge);
  const clear = (shape: Shape, by: number) => (words ? without(shape, boxOf(grow(words, by))) : shape);
  const foot = box(x0, y1 - Math.max(3.5, h * (0.1 + 0.1 * tone)), x1, y1);
  const side = box(x0, y0, x0 + Math.max(4, h * (0.1 + 0.22 * tone)), y1);
  sheet.hatch(clear(both(either(foot, side), face), 3), {
    angle: -56,
    gap: 3.2,
    press: ink * (0.3 + 0.3 * tone),
    width: 1.35,
    inset: 0.4,
    when: at + lasts,
    lasts: lasts * 0.1,
  });
  if (full && words) {
    fillAround(sheet, place, words, { press: ink * 0.62, lead, when: at + lasts, lasts: lasts * 0.1 });
    sheet.hatch(face, { angle: -56, gap: 5, press: ink * 0.13, width: 1.6, inset: 1.2, when: at + lasts, lasts: lasts * 0.1 });
  } else if (tone > 0.45) {
    // A darker stone has light strokes over all of it, but never through the words
    sheet.hatch(clear(face, 8), {
      angle: -56,
      gap: 5.4,
      press: ink * 0.26 * (tone - 0.2),
      width: 1.5,
      inset: 1.6,
      when: at + lasts,
      lasts: lasts * 0.1,
      miss: 0.12,
    });
  }
  for (let i = Math.floor(((w * h) / 2600) * random.uniform(0.4, 1.6)); i > 0; i--) {
    // The grain of the granite
    const x = random.uniform(x0 + 6, x1 - 8);
    const y = random.uniform(y0 + 5, y1 - 5);
    if (words && x > words[0] - 8 && x < words[2] + 4 && y > words[1] - 4 && y < words[3] + 4) continue;
    sheet.line([x, y, x + random.uniform(1.5, 5), y + random.normal(0, 0.7)], {
      width: 1,
      press: ink * 0.3,
      wobble: 0.1,
      step: 2,
      at: at + lasts,
      lasts: lasts * 0.05,
    });
  }
  if (lead !== GREY) sheet.tint(first, lead);
}

/** A stone that a filter leaves out: only a trace of it stays. */
export function trace(sheet: Sheet, place: Box): void {
  const edge = rim(sheet.random, place);
  sheet.line([...edge, edge[0], edge[1]], {
    width: 1.05,
    press: 0.2,
    wobble: 0.35,
    rise: 0.05,
    fall: 0.1,
    least: 0.5,
    step: 4,
  });
}

interface FillStyle {
  press?: number;
  lead?: Lead;
  when?: number;
  lasts?: number;
}

/** Strokes over a stone that get lighter towards its name, so that no hard edge is left around it. */
export function fillAround(sheet: Sheet, place: Box, words: Box, style: FillStyle = {}): void {
  const { press = 0.62, lead = BLUE, when = 0, lasts = 0.1 } = style;
  const face = boxOf(place);
  const rings: readonly (readonly [number | null, number, number])[] = [
    [null, 40, 1],
    [41, 29, 0.76],
    [30, 20, 0.55],
    [21, 12, 0.36],
    [13, 6, 0.21],
    [7, 1, 0.11],
  ];
  for (const [outer, inner, share] of rings) {
    let shape = without(face, boxOf(grow(words, inner)));
    if (outer !== null) shape = both(shape, boxOf(grow(words, outer)));
    sheet.hatch(shape, {
      angle: -56,
      gap: 4,
      press: press * share,
      width: 1.9,
      inset: 0.4,
      vary: 0.3,
      when,
      lasts,
      lead,
    });
  }
}

/** The blue outline of the stone that is pointed at. */
export function mark(sheet: Sheet, place: Box, press = 0.95, width = 1.9): void {
  ring(sheet, rim(sheet.random, place, 0.8), { press, width, at: 0, lasts: 0.4 });
}

/** Many small stones from the front. `tone` and `when` are asked for each of them. */
export function smallStones(
  sheet: Sheet,
  places: readonly Box[],
  tone: (index: number) => number,
  when: (index: number) => number,
  style: StoneStyle & { rough?: number } = {},
): Stones {
  const { rough = 1, ...rest } = style;
  const stones = new Stones();
  for (const [x0, y0, x1, y1] of places) {
    stone(stones, sheet.random, x0, x1, -y1, -y0, rough, (along, up) => [along, -up]);
  }
  drawStones(sheet, stones, tone, when, rest);
  return stones;
}
