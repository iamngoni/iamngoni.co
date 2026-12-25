//
//  iamngoni.dev
//  stones.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Dry stone walls for the pencil: where each stone lies, and the few strokes that draw it.
 * Also what grows between them: grass, leaves and the tall aloes of the valley.
 */
import { clamp, cloud, ease, type Field } from "./field";
import { BLUE } from "./leads";
import { type Random } from "./random";
import type { Sheet } from "./sheet";

/** Numbers for one stone: 14 points on its rim from the upper left, clockwise, as x and y. */
export const RIM = 28;

/** Many stones, each with `RIM` numbers. */
export class Stones {
  private data = new Float32Array(RIM * 512);
  count = 0;

  /** Room for one more stone. Gives where its numbers begin. */
  next(): number {
    const need = (this.count + 1) * RIM;
    if (need > this.data.length) {
      const bigger = new Float32Array(this.data.length * 2);
      bigger.set(this.data);
      this.data = bigger;
    }
    return this.count++ * RIM;
  }

  get rims(): Float32Array {
    return this.data;
  }

  /** The points of one stone. */
  rim(index: number): Float32Array {
    return this.data.subarray(index * RIM, (index + 1) * RIM);
  }

  middle(index: number): [number, number] {
    let x = 0;
    let y = 0;
    const at = index * RIM;
    for (let i = 0; i < RIM; i += 2) {
      x += this.data[at + i];
      y += this.data[at + i + 1];
    }
    return [x / 14, y / 14];
  }

  /** Only the stones with these numbers, in this order. */
  pick(order: ArrayLike<number>): Stones {
    const other = new Stones();
    for (let i = 0; i < order.length; i++) {
      const at = other.next();
      other.data.set(this.rim(order[i]), at);
    }
    return other;
  }
}

/** The stones of one course: where each begins and ends. */
export function course(
  random: Random,
  length: number,
  small: number,
  big: number,
  start = -random.uniform(0, small),
): [number, number][] {
  const out: [number, number][] = [];
  let at = start;
  while (at < length) {
    const width =
      random.next() < 0.7 ? random.uniform(small, big) : random.uniform(big * 0.8, big * 1.35);
    out.push([at, at + width]);
    at += width;
  }
  return out;
}

const flat = new Float64Array(RIM);

/**
 * The rim of one stone on the face of its wall, from `u0` to `u1` along it and from `z0` up to `z1`.
 * `place` puts each point on the paper.
 */
export function stone(
  stones: Stones,
  random: Random,
  u0: number,
  u1: number,
  z0: number,
  z1: number,
  rough: number,
  place: (along: number, up: number) => readonly [number, number],
): void {
  const w = u1 - u0;
  const small = Math.min(w, z1 - z0);
  const e = (k: number) => random.normal() * k * small * rough;
  const c = () => small * random.uniform(0.05, 0.17);
  const c0 = c();
  const c1 = c();
  const c2 = c();
  const c3 = c();
  const g = small * 0.05;
  const a = u0 + g;
  const b = u1 - g;
  const low = z0 + g * 0.6;
  const high = z1 - g * 0.6;
  const middle = (low + high) / 2;
  const topLeft = e(0.055);
  const topRight = e(0.055);
  const footLeft = e(0.05);
  const footRight = e(0.05);
  const points = flat;
  let i = 0;
  const put = (along: number, up: number) => {
    points[i++] = along;
    points[i++] = up;
  };
  put(a + c0, high + topLeft);
  put(a + w * 0.36, high + e(0.05));
  put(a + w * 0.68, high + e(0.05));
  put(b - c1, high + topRight);
  put(b, high + topRight - c1 * 0.8);
  put(b + e(0.05), middle);
  put(b, low + footRight + c2 * 0.7);
  put(b - c2, low + footRight);
  put(a + w * 0.66, low + e(0.045));
  put(a + w * 0.34, low + e(0.045));
  put(a + c3, low + footLeft);
  put(a, low + footLeft + c3 * 0.7);
  put(a + e(0.05), middle);
  put(a, high + topLeft - c0 * 0.8);

  const at = stones.next();
  const rims = stones.rims;
  for (let k = 0; k < RIM; k += 2) {
    const [x, y] = place(points[k], points[k + 1]);
    rims[at + k] = x;
    rims[at + k + 1] = y;
  }
}

const FOOT_LIT_RIGHT = [0, 13, 12, 11, 10, 9, 8, 7];
const REST_LIT_RIGHT = [0, 1, 2, 3, 4, 5, 6];
const FOOT_LIT_LEFT = [3, 4, 5, 6, 7, 8, 9, 10];
const REST_LIT_LEFT = [3, 2, 1, 0, 13, 12, 11];

export interface StoneStyle {
  /** 1 when the light comes from the right, -1 from the left. */
  light?: 1 | -1;
  ink?: number | ((index: number) => number);
  width?: number;
  /** How much grain and shade single stones get. */
  detail?: number;
  lasts?: number;
  /** How dark the joints are at least. */
  joint?: number;
}

/**
 * Each stone is one stroke down its shaded side and along its foot, sometimes a second, lighter one
 * round the rest. `tone` says how dark it is at each stone, `when` when it is laid.
 */
export function drawStones(
  sheet: Sheet,
  stones: Stones,
  tone: (index: number) => number,
  when: (index: number) => number,
  style: StoneStyle = {},
): void {
  const { light = 1, ink = 1, width = 1.05, detail = 1, lasts = 0.004, joint = 0.34 } = style;
  const random = sheet.random;
  const foot = light > 0 ? FOOT_LIT_RIGHT : FOOT_LIT_LEFT;
  const rest = light > 0 ? REST_LIT_RIGHT : REST_LIT_LEFT;
  const rims = stones.rims;
  const path: number[] = [];

  for (let i = 0; i < stones.count; i++) {
    const at = i * RIM;
    const x = (p: number) => rims[at + 2 * p];
    const y = (p: number) => rims[at + 2 * p + 1];
    const wide = Math.abs(x(3) - x(0));
    const size = Math.min(wide, Math.abs(y(9) - y(1)));
    const force = typeof ink === "number" ? ink : ink(i);
    const dark = clamp(tone(i));
    const time = when(i);
    const k = Math.min(1, size / 7);
    const along = (points: number[]) => {
      path.length = 0;
      for (const p of points) path.push(x(p), y(p));
      return path;
    };

    if (random.next() < 0.985 - 0.16 * (1 - dark)) {
      sheet.line(along(foot), {
        width: width * (0.85 + 0.45 * dark) * (0.6 + 0.4 * k),
        press: force * clamp(joint + 0.46 * dark + random.normal(0, 0.07), 0.12, 0.98),
        wobble: 0.22 * k,
        rise: 0.22,
        fall: 0.3,
        least: 0.3,
        step: 3.2,
        at: time,
        lasts,
        vary: 0.24,
      });
    }
    if (random.next() < 0.34 + 0.4 * dark + 0.14 * k) {
      const part = random.next();
      sheet.line(along(part < 0.6 ? rest : part < 0.8 ? rest.slice(0, 4) : rest.slice(3)), {
        width: width * 0.8 * (0.6 + 0.4 * k),
        press: force * clamp(0.2 + 0.34 * dark + random.normal(0, 0.05), 0.08, 0.8),
        wobble: 0.25 * k,
        rise: 0.25,
        fall: 0.35,
        least: 0.2,
        step: 3.2,
        at: time + lasts * 0.5,
        lasts,
        vary: 0.3,
      });
    }
    if (size > 5) {
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      for (let p = 0; p < 14; p++) {
        x0 = Math.min(x0, x(p));
        x1 = Math.max(x1, x(p));
        y0 = Math.min(y0, y(p));
        y1 = Math.max(y1, y(p));
      }
      if (random.next() < (0.1 + 0.3 * dark) * detail) {
        // A stone that is darker than its neighbours
        const n = Math.floor(clamp(wide / 3.1, 3, 9));
        const left = x0 + 1.4;
        const right = x1 - 1.4;
        const top = y0 + 1.4;
        const low = y1 - 1.4;
        const lean = (low - top) * 0.3;
        for (let j = 0; j < n; j++) {
          const at_ = left + ((right - left) * (j + random.uniform(0.2, 0.8))) / n;
          sheet.line([at_ + lean, top + random.uniform(0, 1.5), at_ - lean, low - random.uniform(0, 1.5)], {
            width: width * 0.95,
            press: force * (0.22 + 0.34 * dark) * random.uniform(0.8, 1.15),
            wobble: 0.2,
            rise: 0.1,
            fall: 0.4,
            step: 4,
            at: time + lasts,
            lasts: lasts * 0.5,
          });
        }
      } else if (random.next() < 0.24 * detail) {
        // The grain of the granite
        for (let j = random.integer(1, 4); j > 0; j--) {
          const gx = x0 + (x1 - x0) * random.uniform(0.2, 0.8);
          const gy = y0 + (y1 - y0) * random.uniform(0.2, 0.8);
          sheet.line([gx, gy, gx + random.uniform(1, 3.4), gy + random.uniform(-0.7, 0.7)], {
            width: width * 0.8,
            press: force * 0.3,
            wobble: 0.1,
            step: 2,
            at: time + lasts,
            lasts: lasts * 0.3,
          });
        }
      }
    }
    if (random.next() < 0.1 + 0.35 * dark) {
      // It is dark where the corners meet
      const corner = light > 0 ? 10 : 7;
      sheet.line([x(corner) - 0.5, y(corner) - 0.6, x(corner) + 0.8, y(corner) + 0.5], {
        width: width * 1.7,
        press: force * Math.min(1, 0.5 + 0.5 * dark),
        wobble: 0,
        rise: 0.01,
        fall: 0.01,
        step: 1,
        at: time + lasts,
        lasts: lasts * 0.2,
      });
    }
  }
}

/** A closed blue outline round something that is pointed at or still to come. */
export function ring(
  sheet: Sheet,
  points: ArrayLike<number>,
  style: { press?: number; width?: number; at?: number; lasts?: number } = {},
): void {
  const path = Array.from(points);
  path.push(points[0], points[1]);
  sheet.line(path, {
    width: style.width ?? 1.3,
    press: style.press ?? 0.6,
    lead: BLUE,
    wobble: 0.35,
    rise: 0.05,
    fall: 0.1,
    least: 0.5,
    step: 4,
    at: style.at ?? 0.9,
    lasts: style.lasts ?? 0.02,
  });
}

export interface GrassStyle {
  tall?: readonly [number, number];
  press?: number;
  when?: number | (() => number);
  lean?: number;
  blades?: readonly [number, number];
  width?: number;
}

/** A tuft of grass at one place. */
export function grass(sheet: Sheet, x: number, y: number, style: GrassStyle = {}): void {
  const { tall = [8, 22], press = 0.42, when = 0.9, lean = 0, blades = [3, 7], width = 1 } = style;
  const random = sheet.random;
  const at = typeof when === "number" ? when : when();
  for (let i = random.integer(blades[0], blades[1]); i > 0; i--) {
    const high = random.uniform(tall[0], tall[1]);
    const bend = random.normal(lean, 0.28) * high;
    const foot = x + random.normal(0, 4);
    const ground = y + random.normal(0, 1.2);
    const path: number[] = [];
    for (let k = 0; k < 5; k++) {
      const s = k / 4;
      path.push(foot + bend * Math.pow(s, 1.7), ground - high * s);
    }
    sheet.line(path, {
      width,
      press: press * random.uniform(0.6, 1.2),
      wobble: 0.2,
      rise: 0.05,
      fall: 0.6,
      least: 0.7,
      step: 3,
      at,
      lasts: 0.004,
    });
  }
}

/** Tufts of grass along the ground from `x0` to `x1`. */
export function meadow(
  sheet: Sheet,
  x0: number,
  x1: number,
  count: number,
  ground: number | ((x: number) => number),
  style: GrassStyle = {},
): void {
  for (let i = 0; i < count; i++) {
    const x = sheet.random.uniform(x0, x1);
    grass(sheet, x, typeof ground === "number" ? ground : ground(x), style);
  }
}

/** A fallen stone: a broken block seen a little from above, one side in the shade, its shadow on the ground. */
export function rock(sheet: Sheet, x: number, y: number, w: number, at: number, ink = 0.6): void {
  const random = sheet.random;
  const h = w * random.uniform(0.34, 0.5);
  const d = w * random.uniform(0.16, 0.28);
  const j = (k: number) => random.normal(0, k * w);
  const line = (p: number[], q: number[], k: number) =>
    sheet.line([p[0], p[1], q[0], q[1]], {
      width: 1.3,
      press: ink * k,
      wobble: 0.3,
      over: 1,
      rise: 0.1,
      fall: 0.22,
      at,
      lasts: 0.004,
    });
  const a = [x - w * 0.5, y - h * 0.62 + j(0.04)];
  const b = [x + w * 0.16 + j(0.04), y - h * 0.52 + j(0.03)];
  const c = [x + w * 0.14 + j(0.03), y + j(0.01)];
  const e = [x - w * 0.46 + j(0.02), y - h * 0.06];
  const f = [x + w * 0.5, y - h * 0.7 + j(0.04)];
  const g = [x + w * 0.47, y - h * 0.16];
  const k = [x - w * 0.16 + j(0.05), y - h * 0.62 - d + j(0.03)];
  line(a, b, 0.8);
  line(b, c, 0.85);
  line(e, c, 1.25);
  line(a, e, 1.1);
  line(b, f, 0.7);
  line(f, g, 0.8);
  line(g, c, 1.1);
  line(a, k, 0.7);
  line(k, f, 0.62);
  const n = Math.floor(w / 2.6);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.4) / n;
    const px = a[0] + (b[0] - a[0]) * u;
    const py = a[1] + (b[1] - a[1]) * u;
    const qx = e[0] + (c[0] - e[0]) * u;
    const qy = e[1] + (c[1] - e[1]) * u;
    const v = random.uniform(0.72, 0.98);
    sheet.line([px + (qx - px) * 0.06 + 1.2, py + (qy - py) * 0.06, px + (qx - px) * v - 1.2, py + (qy - py) * v], {
      width: 1.45,
      press: ink * 0.74 * random.uniform(0.8, 1.15),
      wobble: 0.15,
      rise: 0.1,
      fall: 0.35,
      step: 3,
      at: at + 0.003,
      lasts: 0.002,
    });
  }
  for (let i = 0; i < 3; i++) {
    sheet.line([x - w * (0.68 - 0.08 * i), y + 1.5 + i * 1.7, x + w * 0.3, y + 1.5 + i * 1.7 + random.normal(0, 0.5)], {
      width: 1.7,
      press: ink * (1 - 0.24 * i),
      wobble: 0.35,
      at: at + 0.004,
      lasts: 0.003,
    });
  }
}

/** A round part of a tree's crown: x, y, radius. Those in front come last. */
export type Clump = readonly [number, number, number];

export interface LeafStyle {
  /** Where the light comes from. */
  light?: readonly [number, number];
  dense?: number;
  size?: readonly [number, number];
  /** When the leaf at this place is drawn. */
  when?: (x: number, y: number) => number;
  ink?: number;
  seed?: number;
  /** The share of the crown through which the sky is seen. */
  holes?: number;
}

/**
 * A tree's crown out of round clumps. Leaves are short curls, close and dark on the side away from
 * the light. Gives how dark the crown is at each place.
 */
export function leaves(sheet: Sheet, clumps: readonly Clump[], style: LeafStyle = {}): Field {
  const {
    light = [0.75, -0.66],
    dense = 1,
    size = [3.2, 6.4],
    when = () => 0.8,
    ink = 1,
    seed = 5,
    holes = 0.12,
  } = style;
  const random = sheet.random;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y, r] of clumps) {
    x0 = Math.min(x0, x - r);
    y0 = Math.min(y0, y - r);
    x1 = Math.max(x1, x + r);
    y1 = Math.max(y1, y + r);
  }
  x0 = Math.floor(x0) - 12;
  y0 = Math.floor(y0) - 12;
  const w = Math.ceil(x1) + 12 - x0;
  const h = Math.ceil(y1) + 12 - y0;
  const rag = cloud(seed, [5, 2.2]);
  const sky = cloud(seed + 1, [7, 3]);
  const dark = new Float32Array(w * h);
  const inside = new Uint8Array(w * h);
  const ragged = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) ragged[j * w + i] = (rag(x0 + i, y0 + j) - 0.5) * 0.55;
  }
  for (const [cx, cy, r] of clumps) {
    const i0 = Math.max(0, Math.floor(cx - r * 1.4 - x0));
    const i1 = Math.min(w - 1, Math.ceil(cx + r * 1.4 - x0));
    const j0 = Math.max(0, Math.floor(cy - r * 1.4 - y0));
    const j1 = Math.min(h - 1, Math.ceil(cy + r * 1.4 - y0));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const k = j * w + i;
        const dx = (x0 + i - cx) / r;
        const dy = (y0 + j - cy) / (r * 0.86);
        const d = Math.hypot(dx, dy) + ragged[k];
        const lit = dx * light[0] + dy * light[1];
        if (d < 1) {
          dark[k] = clamp(0.6 - 0.52 * lit + 0.1 * d, 0.05, 1);
          inside[k] = 1;
        } else if (d < 1.1 && lit < 0.1 && inside[k]) {
          dark[k] = Math.min(1, dark[k] + 0.3); // what lies behind a clump is darker along its rim
        }
      }
    }
  }
  let area = 0;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const k = j * w + i;
      if (!inside[k]) continue;
      area += 1;
      if (sky(x0 + i, y0 + j) < holes) dark[k] = 0;
    }
  }

  const count = Math.floor((area / 8.5) * dense);
  let made = 0;
  for (let tries = count * 12; made < count && tries > 0; tries--) {
    const k = random.integer(0, w * h);
    if (!inside[k]) continue;
    made += 1;
    const d = dark[k];
    if (random.next() >= 0.1 + 1.05 * Math.pow(d, 1.25)) continue;
    const x = x0 + (k % w);
    const y = y0 + Math.floor(k / w);
    const a = random.uniform(0, Math.PI * 2);
    const length = random.uniform(size[0], size[1]) * (1.15 - 0.3 * d);
    const curl = random.sign() * random.uniform(0.5, 1.5);
    const path: number[] = [];
    for (let t = -0.5; t <= 0.51; t += 0.25) {
      path.push(x + Math.cos(a + curl * t) * t * length, y + Math.sin(a + curl * t) * t * length);
    }
    sheet.line(path, {
      width: 1 + 0.9 * d,
      press: ink * clamp(0.16 + 0.72 * d) * random.uniform(0.75, 1.1),
      wobble: 0.3,
      rise: 0.15,
      fall: 0.3,
      step: 2.2,
      at: when(x, y),
      lasts: 0.002,
    });
  }

  // The hand goes over the dark parts once more
  const mass: Field = (x, y) => {
    let sum = 0;
    for (const [dx, dy] of NEAR) {
      const i = Math.floor(x + dx - x0);
      const j = Math.floor(y + dy - y0);
      if (i >= 0 && j >= 0 && i < w && j < h) sum += dark[j * w + i];
    }
    return sum / NEAR.length;
  };
  for (const [angle, above, most] of [
    [-50, 0.46, 0.4],
    [-28, 0.6, 0.42],
  ]) {
    sheet.shade(mass, {
      angle,
      gap: 4,
      above,
      span: 0.4,
      most: most * ink,
      width: 2,
      box: [x0, y0, x0 + w, y0 + h],
      reach: [10, 26],
      when,
      lasts: 0.003,
      bow: 1.2,
    });
  }
  return mass;
}

const NEAR = [
  [0, 0],
  [2.4, 0],
  [-2.4, 0],
  [0, 2.4],
  [0, -2.4],
] as const;

/** Leaves come out at the tips of the branches first and close the crown from there. */
export function outward(
  random: Random,
  tips: readonly (readonly [number, number])[],
  from: number,
  lasts: number,
  reach = 100,
): (x: number, y: number) => number {
  return (x, y) => {
    let near = Infinity;
    for (const [tx, ty] of tips) near = Math.min(near, Math.hypot(x - tx, y - ty));
    return from + lasts * (0.9 * clamp(near / reach) + 0.1 * random.next());
  };
}

/** A tall aloe: an old stem in a skirt of dry leaves, a crown of thick pointed ones, and a flower on top. */
export function aloe(sheet: Sheet, x: number, y: number, h: number, at: number, turn = 0, ink = 1): void {
  const random = sheet.random;
  const w = h * 0.07;
  const topX = x + turn * h * 0.1;
  const topY = y - h * 0.66;
  const stem = (s: number): [number, number] => [x + turn * h * 0.1 * Math.pow(s, 1.5), y - h * 0.66 * s];

  for (const side of [-1, 1]) {
    const path: number[] = [];
    for (let i = 0; i < 26; i++) {
      const [px, py] = stem(i / 25);
      path.push(px + side * w * 0.92, py);
    }
    sheet.line(path, { width: 1.35, press: ink * (side < 0 ? 0.8 : 0.56), wobble: 0.9, at, lasts: 0.01 });
  }
  for (let i = 0; i < 25; i++) {
    const [px, py] = stem(i / 25);
    for (let k = 0; k < 7; k++) {
      const d = random.uniform(-1, 1);
      const ax = px + d * w;
      sheet.line([ax, py, ax + d * w * 0.6 + random.normal(0, 0.8), py + random.uniform(0.05, 0.11) * h], {
        width: 1.35,
        press: ink * (d < 0.1 ? 0.86 : 0.5) * random.uniform(0.7, 1.15),
        wobble: 0.4,
        rise: 0.1,
        fall: 0.5,
        step: 3,
        at: at + 0.0006 * i,
        lasts: 0.003,
      });
    }
  }

  const n = 17;
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * (i + 0.5)) / n + random.normal(0, 0.06);
    const long = h * random.uniform(0.25, 0.34) * (1.1 - 0.18 * Math.abs(Math.cos(a)));
    const xs: number[] = [];
    const ys: number[] = [];
    for (let k = 0; k < 12; k++) {
      const t = k / 11;
      xs.push(topX + Math.cos(a) * long * t);
      ys.push(topY - Math.sin(a) * long * t * 0.95 + long * 0.42 * Math.abs(Math.cos(a)) * Math.pow(t, 2.1));
    }
    const edge = (side: number, count = 12, share = 1) => {
      const path: number[] = [];
      for (let k = 0; k < count; k++) {
        const b = Math.min(11, k + 1);
        const c = Math.max(0, k - 1);
        const gx = xs[b] - xs[c];
        const gy = ys[b] - ys[c];
        const g = Math.hypot(gx, gy) + 1e-9;
        const m = h * 0.021 * Math.pow(1 - k / 11, 0.7) * side * share;
        path.push(xs[k] - (gy / g) * m, ys[k] + (gx / g) * m);
      }
      return path;
    };
    const start = at + 0.018 + 0.0006 * i;
    for (const side of [1, -1]) {
      sheet.line(edge(side), {
        width: 1.1,
        press: ink * 0.6,
        wobble: 0.25,
        rise: 0.1,
        fall: 0.15,
        least: 0.5,
        step: 3,
        at: start,
        lasts: 0.003,
      });
    }
    if (Math.cos(a) < 0.35) {
      sheet.line(edge(-1, 9, 0.1), {
        width: 1.9,
        press: ink * 0.52,
        wobble: 0.2,
        rise: 0.1,
        fall: 0.5,
        step: 3,
        at: start + 0.002,
        lasts: 0.003,
      });
    }
  }

  for (let k = 0; k < 5; k++) {
    const d = (k - 2) * 0.16 + random.normal(0, 0.02);
    const ax = topX;
    const ay = topY - h * 0.06;
    const bx = ax + Math.sin(d) * h * 0.3;
    const by = ay - Math.cos(d) * h * random.uniform(0.26, 0.34);
    const cx = ax + Math.sin(d) * h * 0.22;
    const cy = ay - h * 0.1;
    const path: number[] = [];
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const p = (1 - t) * (1 - t);
      const q = 2 * t * (1 - t);
      path.push(p * ax + q * cx + t * t * bx, p * ay + q * cy + t * t * by);
    }
    sheet.line(path, { width: 1, press: ink * 0.6, wobble: 0.2, step: 3, at: at + 0.032, lasts: 0.003 });
    for (let j = 0; j < 12; j++) {
      const e = Math.floor((0.55 + (0.45 * j) / 12) * 8);
      const ex = path[2 * e] + random.normal(0, 0.4);
      const ey = path[2 * e + 1] + random.normal(0, 0.4);
      sheet.line([ex, ey, ex + random.sign() * h * 0.012, ey + random.uniform(0.5, 2.4)], {
        width: 1.2,
        press: ink * 0.7,
        wobble: 0,
        step: 1.5,
        at: at + 0.034,
        lasts: 0.002,
      });
    }
  }
}

/** An architect's eye: it looks level, so upright lines stay upright on the paper. */
export class View {
  readonly focal: number;
  readonly x0: number;
  readonly horizon: number;
  readonly eye: number;

  constructor(focal: number, x0: number, horizon: number, eye = 1.7) {
    this.focal = focal;
    this.x0 = x0;
    this.horizon = horizon;
    this.eye = eye;
  }

  /** Where a point of the world is on the paper: across, away, up. */
  at(x: number, away: number, up: number): [number, number] {
    const k = this.focal / away;
    return [this.x0 + x * k, this.horizon - (up - this.eye) * k];
  }
}

/** A curved line on the ground through some points, measured by its length. */
export class GroundPath {
  private readonly xs: number[] = [];
  private readonly ys: number[] = [];
  private readonly way: number[] = [0];
  readonly length: number;

  constructor(points: readonly (readonly [number, number])[], fine = 600) {
    const d = [0];
    for (let i = 1; i < points.length; i++) {
      d.push(d[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    }
    const x = spline(d, points.map((p) => p[0]));
    const y = spline(d, points.map((p) => p[1]));
    for (let i = 0; i < fine; i++) {
      const t = (d[d.length - 1] * i) / (fine - 1);
      this.xs.push(x(t));
      this.ys.push(y(t));
      if (i) {
        this.way.push(
          this.way[i - 1] + Math.hypot(this.xs[i] - this.xs[i - 1], this.ys[i] - this.ys[i - 1]),
        );
      }
    }
    this.length = this.way[fine - 1];
  }

  at(s: number): [number, number] {
    const { way, xs, ys } = this;
    const last = way.length - 1;
    if (s <= 0) return [xs[0], ys[0]];
    if (s >= this.length) return [xs[last], ys[last]];
    let low = 0;
    let high = last;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (way[middle] <= s) low = middle;
      else high = middle;
    }
    const f = (s - way[low]) / (way[high] - way[low] || 1);
    return [xs[low] + (xs[high] - xs[low]) * f, ys[low] + (ys[high] - ys[low]) * f];
  }

  /** The direction away from the path, one unit long. */
  out(s: number): [number, number] {
    const [ax, ay] = this.at(s - 0.05);
    const [bx, by] = this.at(s + 0.05);
    const d = Math.hypot(bx - ax, by - ay) + 1e-9;
    return [(by - ay) / d, -(bx - ax) / d];
  }
}

/** A smooth curve through known points (a cubic spline whose first and last two pieces are one curve). */
export function spline(xs: readonly number[], ys: readonly number[]): (x: number) => number {
  const n = xs.length;
  if (n < 3) {
    return (x) => ys[0] + ((ys[n - 1] - ys[0]) * (x - xs[0])) / (xs[n - 1] - xs[0] || 1);
  }
  const h = xs.slice(1).map((x, i) => x - xs[i]);
  // Second derivatives from a small dense system: these curves have at most a dozen points
  const rows: number[][] = Array.from({ length: n }, () => new Array<number>(n + 1).fill(0));
  if (n === 3) {
    rows[0][0] = 1;
    rows[0][1] = -1;
    rows[2][1] = 1;
    rows[2][2] = -1;
  } else {
    rows[0][0] = h[1];
    rows[0][1] = -(h[0] + h[1]);
    rows[0][2] = h[0];
    rows[n - 1][n - 3] = h[n - 2];
    rows[n - 1][n - 2] = -(h[n - 3] + h[n - 2]);
    rows[n - 1][n - 1] = h[n - 3];
  }
  for (let i = 1; i < n - 1; i++) {
    rows[i][i - 1] = h[i - 1];
    rows[i][i] = 2 * (h[i - 1] + h[i]);
    rows[i][i + 1] = h[i];
    rows[i][n] = 6 * ((ys[i + 1] - ys[i]) / h[i] - (ys[i] - ys[i - 1]) / h[i - 1]);
  }
  for (let i = 0; i < n; i++) {
    let best = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(rows[k][i]) > Math.abs(rows[best][i])) best = k;
    [rows[i], rows[best]] = [rows[best], rows[i]];
    for (let k = i + 1; k < n; k++) {
      const f = rows[k][i] / rows[i][i];
      if (f) for (let c = i; c <= n; c++) rows[k][c] -= f * rows[i][c];
    }
  }
  const m = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = rows[i][n];
    for (let c = i + 1; c < n; c++) sum -= rows[i][c] * m[c];
    m[i] = sum / rows[i][i];
  }
  return (x) => {
    let i = 0;
    while (i < n - 2 && x > xs[i + 1]) i += 1;
    const a = (xs[i + 1] - x) / h[i];
    const b = (x - xs[i]) / h[i];
    return (
      a * ys[i] +
      b * ys[i + 1] +
      (((a * a * a - a) * m[i] + (b * b * b - b) * m[i + 1]) * h[i] * h[i]) / 6
    );
  };
}

