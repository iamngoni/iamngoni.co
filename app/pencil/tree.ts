//
//  iamngoni.dev
//  tree.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * How a baobab grows out of a few numbers: one limb for each of them, with so many branches. The same numbers always
 * give the same tree, so the page knows where a branch ends without drawing it. Measured in units, y goes down.
 */
import { clamp } from "./field";
import { Random } from "./random";

/** The paper it stands on, the ground, and its trunk. */
export const TREE = { width: 700, height: 572, ground: 528, x: 350, high: 238 } as const;
/** Its crown: the middle, and how far it reaches to the sides and up. */
export const CROWN = { x: 350, y: 366, wide: 320, high: 284 } as const;
/** From left to right in degrees, where 90 is straight up. */
const FROM = 190;
const TO = -10;

export type Point = readonly [number, number];

/** A line that gets thinner: x, y, x, y ... and its width at both ends. */
export interface Twig {
  path: number[];
  thick: number;
  thin: number;
}

export interface Branch extends Twig {
  twigs: Twig[];
  tip: Point;
}

export interface Limb extends Twig {
  branches: Branch[];
}

const degrees = (a: number) => (a * Math.PI) / 180;
const toward = (a: number): Point => [Math.cos(degrees(a)), -Math.sin(degrees(a))];
const mix = (a: number, b: number, f: number) => a + (b - a) * f;
const angleOf = (x: number, y: number) => (Math.atan2(-y, x) * 180) / Math.PI;

/** Half the width of the trunk so far above the ground, as a share of its height. */
export function trunkAt(v: number): number {
  const known = [0, 136, 0.04, 113, 0.12, 97, 0.28, 88, 0.5, 84, 0.72, 81, 0.88, 76, 1, 66];
  let i = 2;
  while (i < known.length - 2 && known[i] < v) i += 2;
  const f = clamp((v - known[i - 2]) / (known[i] - known[i - 2]));
  return mix(known[i - 1], known[i + 1], f * f * (3 - 2 * f));
}

/** A crooked way from one point to another that starts and ends in given directions. */
function grow(random: Random, from: Point, to: Point, starts: Point, ends: Point, crooked: number): number[] {
  const far = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const n = Math.max(6, Math.round(far / 11));
  const bend = far * 0.38;
  const [f1, f2] = [random.uniform(1.3, 2.4), random.uniform(3, 5.2)];
  const [h1, h2] = [random.uniform(0, 6.28), random.uniform(0, 6.28)];
  const path: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const s = 1 - t;
    const [a, b, c, d] = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
    // It keeps to both of its ends and wanders in between
    const off = crooked * Math.sin(Math.PI * t) * (Math.sin(f1 * 6.28 * t + h1) + 0.5 * Math.sin(f2 * 6.28 * t + h2));
    const x = a * from[0] + b * (from[0] + starts[0] * bend) + c * (to[0] - ends[0] * bend) + d * to[0];
    const y = a * from[1] + b * (from[1] + starts[1] * bend) + c * (to[1] - ends[1] * bend) + d * to[1];
    path.push(x - (off * (to[1] - from[1])) / far, y + (off * (to[0] - from[0])) / far);
  }
  return path;
}

/** The point of a path at a share of its way, and the direction there. */
function along(path: readonly number[], share: number): { at: Point; way: Point } {
  const last = path.length / 2 - 1;
  const i = Math.min(last - 1, Math.floor(share * last));
  const f = share * last - i;
  const [x0, y0, x1, y1] = path.slice(2 * i, 2 * i + 4);
  const long = Math.hypot(x1 - x0, y1 - y0) || 1;
  return { at: [mix(x0, x1, f), mix(y0, y1, f)], way: [(x1 - x0) / long, (y1 - y0) / long] };
}

/** The short crooked fingers of a branch, and theirs. */
function fingers(random: Random, path: readonly number[], thick: number): Twig[] {
  const twigs: Twig[] = [];
  const sprout = (from: Point, angle: number, long: number, thick_: number, more: number) => {
    const [ux, uy] = toward(angle);
    const [ex, ey] = toward(angle + random.normal(0, 26));
    const to: Point = [from[0] + ux * long, from[1] + uy * long];
    const own = grow(random, from, to, [ux, uy], [ex, ey], long * 0.05);
    twigs.push({ path: own, thick: thick_, thin: 0.9 });
    for (let k = 0; k < more; k++) {
      const { at, way } = along(own, random.uniform(0.4, 0.95));
      const turn = (k % 2 ? 1 : -1) * random.uniform(24, 62);
      sprout(at, angleOf(...way) + turn, long * random.uniform(0.32, 0.55), thick_ * 0.66, 0);
    }
  };
  const count = 5 + random.integer(0, 3);
  for (let k = 0; k < count; k++) {
    const share = 0.3 + (0.66 * (k + random.uniform(0, 0.8))) / count;
    const { at, way } = along(path, share);
    const turn = (k % 2 ? 1 : -1) * random.uniform(26, 60);
    sprout(at, angleOf(...way) + turn, random.uniform(20, 46) * (1.2 - 0.6 * share), mix(thick * 0.5, 1.4, share), 2);
  }
  const { at, way } = along(path, 0.999);
  for (const turn of [-26, 22]) sprout(at, angleOf(...way) + turn * random.uniform(0.7, 1.3), random.uniform(10, 18), 1.2, 0);
  return twigs;
}

const grown = new Map<string, Limb[]>();

/** The limbs of a tree from left to right, with as many branches as it says for each. */
export function growTree(counts: readonly number[]): Limb[] {
  const key = counts.join(" ");
  const known = grown.get(key);
  if (known) return known;

  const random = new Random(51);
  const all = counts.reduce((sum, n) => sum + n + 0.7, 0);
  let next = FROM;
  const limbs = counts.map((n): Limb => {
    const [a0, a1] = [next, (next -= ((FROM - TO) * (n + 0.7)) / all)];
    const middle = (a0 + a1) / 2;
    const onCrown = (angle: number, share: number): Point => {
      const [ux, uy] = toward(angle);
      return [CROWN.x + ux * CROWN.wide * share, CROWN.y + uy * CROWN.high * share];
    };
    // The outer limbs leave the trunk lower down, and all of them want to go up first
    const side = Math.cos(degrees(middle));
    const base: Point = [TREE.x + side * 58, TREE.ground - TREE.high * (1.02 - 0.24 * side * side)];
    const thick = 8.6 * Math.sqrt(n) + 8;
    const path = grow(random, base, onCrown(middle, n > 3 ? 0.74 : 0.62), toward(mix(middle, 90, 0.42)), toward(mix(middle, 90, -0.12)), 5);
    const branches = Array.from({ length: n }, (_, j): Branch => {
      const place = (j + 0.5) / n;
      const ring = n < 3 ? 0.98 : [1, 0.8, 0.93, 0.7][j % 4];
      const tip = onCrown(mix(a0, a1, place) + random.normal(0, 0.6), ring + random.normal(0, 0.012));
      const fork = clamp(1 - 0.7 * Math.abs(2 * place - 1) ** 0.8 - (1 - ring) * 0.8, 0.26, 0.99);
      const { at, way } = along(path, fork);
      const out = toward(angleOf(tip[0] - CROWN.x, tip[1] - CROWN.y) + random.normal(0, 16));
      const own = clamp(mix(thick, thick * 0.3, fork) * 0.3, 2.2, 5.2);
      const branch = grow(random, at, tip, way, out, 4.5);
      return { path: branch, thick: own, thin: 1.3, tip, twigs: fingers(random, branch, own) };
    });
    return { path, thick, thin: thick * 0.24, branches };
  });
  grown.set(key, limbs);
  return limbs;
}

/** All branches in one row, from the first limb to the last. */
export const branchesOf = (counts: readonly number[]): Branch[] => growTree(counts).flatMap(({ branches }) => branches);

/** Which branch is meant by a point: the one whose end is nearest, or whose wood is touched. */
export function branchAt(counts: readonly number[], x: number, y: number, reach: number): number | undefined {
  let best: number | undefined;
  let least = reach;
  branchesOf(counts).forEach(({ path, tip }, i) => {
    let far = Math.hypot(tip[0] - x, tip[1] - y);
    // The outer half of its wood counts too, but an end that is as near wins
    for (let k = path.length >> 2; k < path.length / 2; k++) far = Math.min(far, 4 + 1.4 * Math.hypot(path[2 * k] - x, path[2 * k + 1] - y));
    if (far < least) [best, least] = [i, far];
  });
  return best;
}
