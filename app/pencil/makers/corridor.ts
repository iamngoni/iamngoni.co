//
//  iamngoni.dev
//  corridor.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The two walls of the narrow passage, its floor and the grass in front of it, rolled out flat. walk.ts
 * stands them up. A stroke's time says here how near one has to be before it is drawn, as a share of `SIGHT`.
 */
import { cloud, clamp } from "../field";
import type { Sheet } from "../sheet";

/** So many units of the paper are one metre. */
export const METRE = 100;
/** Every part has a strip of this width for itself. */
export const STRIP = 10_000;
export const PART = { left: 0, right: 1, floor: 2, leftFront: 3, rightFront: 4, grass: 5 } as const;
/** How far the passage goes, and how high its walls are. */
export const LONG = 30;
export const TALL = [8.6, 9.6] as const;
/** How thick the walls are where one goes in, and how far the grass reaches. */
export const THICK = 3;
export const GRASS = 4;

/** Nobody sees further than so many metres. */
export const SIGHT = 100;

const COURSE = 0.2;
const ALWAYS = 0.99;

export function drawCorridor(sheet: Sheet): void {
  const random = sheet.random;
  for (const [side, high] of TALL.entries()) {
    drawSide(sheet, side * STRIP, LONG, high, side ? 0.3 : 0.56, side);
    drawSide(sheet, (PART.leftFront + side) * STRIP, THICK, high, side ? 0.5 : 0.36, side + 5);
    // The corner where one goes in, and the foot of the wall
    for (const part of [side, PART.leftFront + side]) {
      const path: number[] = [];
      for (let z = 0; z <= high; z += COURSE) path.push(part * STRIP + random.normal(0, 0.8), z * METRE);
      sheet.line(path, { width: 1.7, press: 0.8, wobble: 0.5, step: 20, at: ALWAYS, lasts: 0 });
    }
  }
  drawFloor(sheet);
  for (let i = 0; i < 260; i++) {
    // Grass and dry stalks before the entrance
    const x = PART.grass * STRIP + random.uniform(1, 2 * GRASS - 1) * METRE;
    const y = -random.uniform(0.1, GRASS) * METRE;
    const long = random.uniform(5, 26);
    sheet.line([x, y, x + long / 2, y + random.normal(0, 2), x + long, y + random.normal(0, 4)], {
      width: 1.3,
      press: random.uniform(0.25, 0.6),
      wobble: 0.6,
      step: 8,
      at: random.uniform(4, 12) / SIGHT,
      lasts: 0,
    });
  }
}

/** One wall: its stones, some of them darker, and long slanting shade over them. */
function drawSide(sheet: Sheet, x0: number, long: number, high: number, tone: number, number: number): void {
  const random = sheet.random;
  const stain = cloud(9 + number, [[3.4, 1.7], 0.9]);
  const rows = Math.floor(high / COURSE);
  for (let row = 0; row < rows; row++) {
    const z = row * COURSE;
    for (let a = 0; a < long; ) {
      // The joints between two courses are never quite straight
      const b = Math.min(long, a + random.uniform(0.7, 2.2));
      const path: number[] = [];
      for (let d = a; d < b; d += 0.13) path.push(x0 + d * METRE, z * METRE + random.normal(0, 0.9));
      path.push(x0 + b * METRE, z * METRE);
      if (path.length > 5) {
        sheet.line(path, {
          width: 1.25,
          press: (row ? 0.56 : 0.8) * random.uniform(0.75, 1.15),
          wobble: 0.5,
          rise: 0.06,
          fall: 0.1,
          step: 13,
          at: row % 2 && row ? random.uniform(12, 40) / SIGHT : ALWAYS,
          lasts: 0,
        });
      }
      a = b + random.uniform(0, 0.05);
    }
    for (let d = random.uniform(0.05, 0.4); d < long; ) {
      const wide = random.uniform(0.26, 0.62);
      const x = x0 + d * METRE;
      sheet.line([x + random.normal(0, 1), z * METRE + 1, x + random.normal(0, 0.8), (z + COURSE / 2) * METRE, x + random.normal(0, 1), (z + COURSE) * METRE - 1], {
        width: 1.2,
        press: 0.56 * random.uniform(0.7, 1.15),
        wobble: 0.3,
        step: 10,
        at: random.uniform(7, 24) / SIGHT,
        lasts: 0,
      });
      const dark = stain(d + wide / 2, z) * 0.9 + tone * 0.5;
      if (random.next() < dark - 0.42) {
        // A darker stone
        const n = Math.round(wide / random.uniform(0.045, 0.075));
        for (let i = 0; i < n; i++) {
          const at = d + ((i + 0.4) * wide) / n;
          sheet.line([x0 + at * METRE, (z + 0.02) * METRE, x0 + (at + 0.05) * METRE, (z + COURSE - 0.02) * METRE], {
            width: 1.35,
            press: clamp(dark) * random.uniform(0.4, 0.62),
            wobble: 0.3,
            step: 10,
            at: random.uniform(5, 13) / SIGHT,
            lasts: 0,
          });
        }
      }
      d += wide;
    }
  }
  for (let i = Math.round(long * high * 5.5 * (0.35 + tone)); i > 0; i--) {
    const d = random.uniform(0, long);
    const z = random.uniform(-0.3, high - 0.4);
    const dark = clamp(tone * 0.7 + 0.75 * (stain(d, z) - 0.3) + (z < 0.7 ? 0.25 : 0));
    if (random.next() > dark + 0.15) continue;
    const span = random.uniform(0.4, 1.15);
    const [foot, head] = [Math.max(0.02, z), Math.min(high, z + span)];
    sheet.line([x0 + d * METRE, foot * METRE, x0 + (d + span * 0.24) * METRE, ((foot + head) / 2) * METRE, x0 + (d + span * 0.5) * METRE, head * METRE], {
      width: 1.6,
      press: (0.16 + 0.4 * dark) * random.uniform(0.75, 1.1),
      wobble: 0.7,
      rise: 0.18,
      fall: 0.34,
      step: 16,
      at: random.uniform(9, 34) / SIGHT,
      lasts: 0,
    });
  }
  for (let i = Math.round(long * high * 11 * (0.3 + tone)); i > 0; i--) {
    // Finer shade that only shows from near by
    const d = random.uniform(0, long);
    const z = random.uniform(0, high - 0.5);
    if (random.next() > tone * 0.8 + 0.7 * (stain(d, z) - 0.25)) continue;
    const span = random.uniform(0.16, 0.5);
    sheet.line([x0 + d * METRE, z * METRE, x0 + (d + span * 0.22) * METRE, (z + span / 2) * METRE, x0 + (d + span * 0.46) * METRE, (z + span) * METRE], {
      width: 1.4,
      press: random.uniform(0.22, 0.5),
      wobble: 0.4,
      rise: 0.2,
      fall: 0.4,
      step: 10,
      at: random.uniform(2, 5) / SIGHT,
      lasts: 0,
    });
  }
}

/** Flat stones, worn and uneven. Along the strip it goes into the passage, up it goes from left to right. */
function drawFloor(sheet: Sheet): void {
  const random = sheet.random;
  const x0 = PART.floor * STRIP;
  for (let d = 0.15; d < LONG - 1; ) {
    const step = random.uniform(0.28, 0.52);
    const path: number[] = [];
    for (let i = 0; i < 7; i++) path.push(x0 + (d + random.normal(0, 0.035)) * METRE, (-0.64 + (1.22 * i) / 6) * METRE);
    sheet.line(path, { width: 1.3, press: 0.6, wobble: 0.6, step: 10, at: random.uniform(9, 26) / SIGHT, lasts: 0 });
    for (let n = random.integer(1, 3); n > 0; n--) {
      const y = random.uniform(-0.5, 0.48) * METRE;
      sheet.line([x0 + d * METRE, y, x0 + (d + step) * METRE, y + random.normal(0, 4)], {
        width: 1.2,
        press: 0.5,
        wobble: 0.4,
        step: 12,
        at: random.uniform(5, 14) / SIGHT,
        lasts: 0,
      });
    }
    d += step;
  }
}
