//
//  iamngoni.dev
//  baobab.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** A baobab in the dry season, when it looks as if it stands on its head. Its branches come one after the other. */
import { clamp, ease, Mask, type Field } from "../field";
import { BLUE } from "../leads";
import type { Random } from "../random";
import type { Box } from "../shape";
import { outline } from "../shape";
import type { Sheet } from "../sheet";
import { meadow } from "../stones";
import { branchesOf, CROWN, growTree, TREE, trunkAt, type Branch, type Limb, type Twig } from "../tree";

export interface BaobabPlan {
  /** How many branches each limb has, from left to right. */
  counts: readonly number[];
  /** When each branch comes: the first one is 0. */
  turns: readonly number[];
  /** The branches that carry a fruit. */
  fruits: readonly number[];
}

/** The trunk and its limbs are drawn first. This is the moment when the first branch comes. */
export const BRANCHES = 0.36;
const LAST = 0.97;

const FOLDS = [-0.84, -0.6, -0.36, -0.14, 0.1, 0.33, 0.55, 0.8];
/** Where a fold runs, on its way up. */
const foldAt = (f: number, v: number) => f + 0.05 * Math.sin(v * 5 + f * 9) + 0.03 * Math.sin(v * 13 + f * 5);

/** The shading of the site: long light strokes first, then again and across where it is darker. */
const PASSES = [
  [-54, 4.2, 1.9, 0.1, 0.55, 0.44, 24, 80, 2],
  [-50, 4, 1.8, 0.3, 0.5, 0.48, 20, 64, 1.6],
  [-60, 3.9, 1.8, 0.46, 0.4, 0.52, 16, 48, 1.3],
  [-32, 3.9, 1.7, 0.6, 0.34, 0.56, 12, 36, 1],
] as const;

function tones(sheet: Sheet, tone: Field, box: Box, when: (x: number, y: number) => number): void {
  for (const [angle, gap, width, above, span, most, short, long, bow] of PASSES) {
    sheet.shade(tone, { angle, box, gap, width, above, span, most, reach: [short, long], bow, wobble: 0.45, when, lasts: 0.004 });
  }
}

/** Two lines to the left and to the right of a path that gets thinner. */
function sidesOf({ path, thick, thin }: Twig): [number[], number[]] {
  const last = path.length / 2 - 1;
  const sides: [number[], number[]] = [[], []];
  for (let i = 0; i <= last; i++) {
    const [a, b] = [Math.max(0, i - 1), Math.min(last, i + 1)];
    const dx = path[2 * b] - path[2 * a];
    const dy = path[2 * b + 1] - path[2 * a + 1];
    const half = (thick + (thin - thick) * (i / last) ** 0.8) / 2 / (Math.hypot(dx, dy) || 1);
    sides[0].push(path[2 * i] + dy * half, path[2 * i + 1] - dx * half);
    sides[1].push(path[2 * i] - dy * half, path[2 * i + 1] + dx * half);
  }
  return sides;
}

const ringOf = (left: readonly number[], right: readonly number[]) => {
  const ring = [...left];
  for (let i = right.length - 2; i >= 0; i -= 2) ring.push(right[i], right[i + 1]);
  return ring;
};

/** Something thin that gets thinner, in a few pulls. */
function pull(sheet: Sheet, { path, thick, thin }: Twig, press: number, at: number, lasts: number, blue = false): void {
  const last = path.length / 2 - 1;
  const pulls = Math.max(1, Math.round(last / 4));
  for (let i = 0; i < pulls; i++) {
    const from = Math.floor((last * i) / pulls);
    const to = Math.min(last, Math.ceil((last * (i + 1)) / pulls) + 1);
    const share = (i + 0.5) / pulls;
    sheet.line(path.slice(2 * from, 2 * to + 2), {
      width: 0.6 + thick + (thin - thick) * share,
      press: press * (1 - 0.12 * share),
      lead: blue ? BLUE : undefined,
      wobble: 0.3,
      rise: 0.08,
      fall: 0.14,
      least: 0.6,
      step: 3.2,
      at: at + (lasts * i) / pulls,
      lasts: lasts / pulls,
    });
  }
}

function drawBranch(sheet: Sheet, branch: Branch, at: number, lasts: number, blue = false): void {
  pull(sheet, branch, 0.9, at, lasts * 0.6, blue);
  branch.twigs.forEach((twig, i) => pull(sheet, twig, 0.8, at + lasts * (0.3 + (0.6 * i) / branch.twigs.length), lasts * 0.1, blue));
}

function drawFruit(sheet: Sheet, random: Random, [x, y]: readonly [number, number], at: number): void {
  const y1 = y + random.uniform(14, 24);
  sheet.line([x, y, x + 0.6, y1], { width: 1, press: 0.66, wobble: 0.3, step: 3, at, lasts: 0.002 });
  const rim: number[] = [];
  for (let i = 0; i < 24; i++) rim.push(x + 0.6 + Math.cos(i * 0.274) * 5.8, y1 + 9.6 + Math.sin(i * 0.274) * 9.6);
  sheet.line(rim, { width: 1.4, press: 0.9, wobble: 0.1, rise: 0.05, fall: 0.08, least: 0.6, step: 2, at, lasts: 0.003 });
  sheet.hatch(outline(rim), { angle: -56, gap: 2, press: 0.72, width: 1.4, when: at + 0.003, lasts: 0.001 });
}

function drawLimbs(sheet: Sheet, limbs: readonly Limb[]): void {
  const { x: cx, ground, high } = TREE;
  const solid = new Mask(TREE.width, TREE.height);
  // The biggest ones are in front
  [...limbs]
    .sort((a, b) => b.thick - a.thick)
    .forEach((limb, order) => {
      const at = 0.16 + (0.16 * order) / limbs.length;
      const since = sheet.length;
      const { path, thick, thin } = limb;
      const [left, right] = sidesOf(limb);
      const last = path.length / 2 - 1;
      // Round wood: dark on the side that looks down and to the left
      const tone: Field = (x, y) => {
        let near = Infinity;
        let i = 0;
        for (let k = 0; k <= last; k++) {
          const d = Math.hypot(path[2 * k] - x, path[2 * k + 1] - y);
          if (d < near) [near, i] = [d, k];
        }
        const half = (thick + (thin - thick) * (i / last) ** 0.8) / 2;
        if (near > half) return 0;
        return clamp(0.36 + (0.5 * ((path[2 * i] - x) * 0.62 + (y - path[2 * i + 1]) * 0.78)) / half);
      };
      const xs = [...left, ...right].filter((_, i) => i % 2 === 0);
      const ys = [...left, ...right].filter((_, i) => i % 2);
      tones(sheet, tone, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], () => at + 0.03);
      for (const side of [left, right]) {
        for (let i = 0; i < last - 1; i += 4) {
          sheet.line(side.slice(2 * i, 2 * i + 14), { width: 1.5, press: 0.84, wobble: 0.5, rise: 0.1, fall: 0.2, step: 4, at: at + (0.03 * i) / last, lasts: 0.01 });
        }
      }
      // Where it comes out of the trunk there is no edge between them, but further down only the trunk is seen
      sheet.hide((x, y) => {
        const v = (ground - y) / high;
        return solid.has(x, y) || (v < 0.84 && Math.abs(x - cx) < trunkAt(v));
      }, since);
      solid.outline(ringOf(left, right));
    });
}

function drawTrunk(sheet: Sheet): void {
  const random = sheet.random;
  const { x: cx, ground, high } = TREE;
  const at = (v: number) => 0.05 + 0.12 * v;
  const tone: Field = (x, y) => {
    const v = (ground - y) / high;
    if (v < 0 || v > 1) return 0;
    const u = (x - cx) / trunkAt(v);
    if (Math.abs(u) > 1) return 0;
    let fold = 0;
    for (const f of FOLDS) {
      const c = foldAt(f, v);
      fold = Math.max(fold, Math.exp(-(((u - c) / 0.05) ** 2)) * (0.35 + 0.65 * (1 - v) ** 0.6));
      if (u < c) fold = Math.max(fold, 0.55 * clamp((u - c) / 0.16 + 1) * (1 - 0.5 * v));
    }
    // It fades where the limbs begin, because they bring their own shade
    return clamp(0.24 - 0.5 * u + 0.5 * fold + 2.5 * clamp(0.1 - v, 0, 0.1)) * (1 - 0.8 * ease(0.8, 0.98, v));
  };
  tones(sheet, tone, [cx - 136, ground - high, cx + 136, ground], (_x, y) => at((ground - y) / high));

  const line = (f: number, from: number, to: number) => {
    const path: number[] = [];
    for (let i = 0; i <= 18; i++) {
      const v = from + ((to - from) * i) / 18;
      path.push(cx + foldAt(f, v) * trunkAt(v), ground - v * high);
    }
    return path;
  };
  for (let i = 0; i < 38; i++) {
    const f = i < 9 ? -0.9 + (1.8 * i) / 8 : random.uniform(-0.95, 0.95);
    const from = random.uniform(0, 0.66);
    sheet.line(line(f, from, Math.min(0.94, from + random.uniform(0.1, 0.44))), {
      width: 1.2,
      press: random.uniform(0.26, 0.66),
      wobble: 0.7,
      rise: 0.2,
      fall: 0.4,
      at: at(from) + 0.02,
      lasts: 0.01,
    });
  }
  for (const side of [-1, 1]) {
    for (let from = 0; from < 0.9; from += 0.3) {
      const path: number[] = [];
      for (let i = 0; i <= 14; i++) {
        const v = Math.min(0.9, from + (0.34 * i) / 14);
        path.push(cx + side * (trunkAt(v) + 2.4 * Math.sin(v * 13 + side)), ground - v * high);
      }
      sheet.line(path, { width: 1.7, press: side < 0 ? 0.94 : 0.7, wobble: 0.6, rise: 0.1, fall: 0.2, step: 4, at: at(from), lasts: 0.03 });
    }
  }
}

/** The whole tree, from the ground up. A branch comes when it is its turn, so the tree may stop anywhere. */
export function drawBaobab(sheet: Sheet, { counts, turns, fruits }: BaobabPlan): void {
  const random = sheet.random;
  const { x: cx, ground } = TREE;
  sheet.guide(cx, CROWN.y - CROWN.high - 30, cx, ground + 34, { press: 0.5, twice: 0.4, at: 0, lasts: 0.04 });
  sheet.guide(26, ground, TREE.width - 26, ground, { press: 0.5, twice: 0.4, at: 0, lasts: 0.04 });
  const arc: number[] = [];
  for (let i = 0; i < 60; i++) {
    const a = Math.PI * (1.02 + (0.96 * i) / 59);
    arc.push(CROWN.x + Math.cos(a) * CROWN.wide, CROWN.y + Math.sin(a) * CROWN.high);
  }
  sheet.line(arc, { width: 1.4, press: 0.5, lead: BLUE, wobble: 0.9, rise: 0.05, fall: 0.08, least: 0.4, step: 9, at: 0.02, lasts: 0.06 });

  drawTrunk(sheet);
  const limbs = growTree(counts);
  drawLimbs(sheet, limbs);

  const step = (LAST - BRANCHES) / Math.max(1, turns.length);
  branchesOf(counts).forEach((branch, i) => {
    const at = BRANCHES + step * (turns[i] ?? i);
    drawBranch(sheet, branch, at, step * 1.6);
    if (fruits.includes(i)) drawFruit(sheet, random, branch.tip, at + step * 1.5);
  });

  for (let i = 0; i < 9; i++) {
    const y = ground + 2 + i * 2.6;
    sheet.line([cx - random.uniform(110, 220) * (1 - i / 14), y, cx + random.uniform(60, 130) * (1 - i / 14), y + random.normal(0, 1)], {
      width: 2,
      press: 0.6 - 0.05 * i,
      at: 0.16,
      lasts: 0.02,
    });
  }
  meadow(sheet, 40, cx - 96, 34, ground + 5, { tall: [6, 17], when: 0.2 });
  meadow(sheet, cx + 100, TREE.width - 40, 34, ground + 5, { tall: [6, 17], when: 0.22 });
}

/** Some of its branches once more, in blue. With their limb when they are all that grows on it. */
export function drawChosen(sheet: Sheet, counts: readonly number[], chosen: readonly number[]): void {
  let first = 0;
  const lasts = 0.9 / Math.max(1, chosen.length);
  let k = 0;
  for (const limb of growTree(counts)) {
    const own = limb.branches.map((_, i) => first + i).filter((i) => chosen.includes(i));
    if (own.length === limb.branches.length && chosen.length > 1) {
      for (const side of sidesOf(limb)) sheet.line(side, { width: 1.8, press: 0.8, lead: BLUE, wobble: 0.6, rise: 0.05, fall: 0.1, at: 0, lasts: 0.2 });
    }
    for (const i of own) drawBranch(sheet, limb.branches[i - first], 0.05 + (k++ * 0.9) / Math.max(1, chosen.length), lasts, true);
    first += limb.branches.length;
  }
}
