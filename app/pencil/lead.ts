//
//  iamngoni.dev
//  lead.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * What pencil lead does on paper. Light pressure leaves lead only on the highest grains of the paper,
 * more pressure also fills the hollows. A stroke never darkens itself, but strokes on top of each
 * other do. The graphics card draws the same thing in renderer.ts; `rub` here is for browsers
 * that have none, and it is what the two are compared with.
 */
import { clamp } from "./field";
import { Random } from "./random";
import { POINT_BYTES, WIDTH_STEPS, type PackedStrokes } from "./strokes";

/** Soft graphite, and the light blue of a draughtsman's guide lines. */
export const GRAPHITE = [38, 38, 42] as const;
export const SKY = [58, 146, 220] as const;

/** Points along one side of the paper's pattern. It repeats without a seam. */
export const TOOTH_SIZE = 512;

/** Softens a pattern that goes on at the other side when it ends. `size` is a power of two. */
function blur(from: Float32Array, size: number, spread: number): Float32Array {
  const reach = Math.max(1, Math.ceil(spread * 3));
  const last = size - 1;
  const across = new Float32Array(size * size);
  const both = new Float32Array(size * size);
  for (let k = -reach; k <= reach; k++) {
    const weight = Math.exp(-(k * k) / (2 * spread * spread));
    for (let row = 0; row < size * size; row += size) {
      for (let x = 0; x < size; x++) across[row + x] += weight * from[row + ((x + k) & last)];
    }
  }
  for (let k = -reach; k <= reach; k++) {
    const weight = Math.exp(-(k * k) / (2 * spread * spread));
    for (let y = 0; y < size; y++) {
      const row = y * size;
      const other = ((y + k) & last) * size;
      for (let x = 0; x < size; x++) both[row + x] += weight * across[other + x];
    }
  }
  return both;
}

function spreadOf(values: Float32Array): number {
  let square = 0;
  for (const value of values) square += value * value;
  return Math.sqrt(square / values.length) || 1;
}

/**
 * The tooth of drawing paper: every height is as common as any other.
 * `ratio` is how many points of the screen one unit of the page has, because grain does not grow with it.
 */
export function tooth(ratio: number): Uint8Array {
  const random = new Random(3);
  const size = TOOTH_SIZE;
  const noise = () => {
    const values = new Float32Array(size * size);
    for (let i = 0; i < values.length; i++) values[i] = random.normal();
    return values;
  };
  const fine = blur(noise(), size, 0.28 * ratio);
  const coarse = blur(noise(), size, 0.65 * ratio);
  const a = 1 / spreadOf(fine);
  const b = 0.5 / spreadOf(coarse);
  const all = 1 / Math.sqrt(1 + 0.25);
  const out = new Uint8Array(size * size);
  for (let i = 0; i < out.length; i++) {
    const z = (fine[i] * a + coarse[i] * b) * all;
    out[i] = Math.round(255 / (1 + Math.exp(-0.07056 * z * z * z - 1.5976 * z)));
  }
  return out;
}

const soft = (from: number, to: number, x: number) => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** How much a stroke of this pressure covers a grain of this height. */
export function cover(pressure: number, grain: number): number {
  const lead =
    0.24 * soft(0, 0.16, pressure) +
    0.76 * soft(0.5 - 1.25 * pressure, 1.14 - 0.6 * pressure, grain);
  return 0.95 * lead * (0.18 + 0.82 * pressure);
}

/** How a drawing lies on its picture. */
export interface Lay {
  /** Points of the picture for one unit of the page. */
  ratio: number;
  /** Where the drawing begins, in units of the page. */
  x: number;
  y: number;
}

/** Draws all strokes without a graphics card. Gives a see-through picture of width × height points. */
export function rub(
  strokes: PackedStrokes,
  { ratio, x: shiftX, y: shiftY }: Lay,
  width: number,
  height: number,
  paper: Uint8Array,
): Uint8ClampedArray<ArrayBuffer> {
  const floats = new Float32Array(strokes.points);
  const bytes = new Uint8Array(strokes.points);
  const pressure = new Float32Array(width * height);
  const touched: number[] = [];
  const picture = new Float32Array(width * height * 4);

  for (let s = 0; s + 1 < strokes.first.length; s++) {
    const a = strokes.first[s] + 1;
    const b = strokes.first[s + 1] + 1;
    touched.length = 0;
    for (let i = a; i < b - 1; i++) {
      const x0 = (floats[4 * i] + shiftX) * ratio;
      const y0 = (floats[4 * i + 1] + shiftY) * ratio;
      const x1 = (floats[4 * i + 4] + shiftX) * ratio;
      const y1 = (floats[4 * i + 5] + shiftY) * ratio;
      const at = i * POINT_BYTES + 12;
      const r0 = (bytes[at] / WIDTH_STEPS) * ratio;
      const r1 = (bytes[at + POINT_BYTES] / WIDTH_STEPS) * ratio;
      const p0 = bytes[at + 1] / 255;
      const p1 = bytes[at + POINT_BYTES + 1] / 255;
      const reach = Math.max(r0, r1) + 1;
      const left = Math.max(0, Math.floor(Math.min(x0, x1) - reach));
      const right = Math.min(width - 1, Math.ceil(Math.max(x0, x1) + reach));
      const top = Math.max(0, Math.floor(Math.min(y0, y1) - reach));
      const bottom = Math.min(height - 1, Math.ceil(Math.max(y0, y1) + reach));
      const dx = x1 - x0;
      const dy = y1 - y0;
      const square = dx * dx + dy * dy;
      for (let y = top; y <= bottom; y++) {
        for (let x = left; x <= right; x++) {
          const px = x + 0.5 - x0;
          const py = y + 0.5 - y0;
          const t = square > 1e-6 ? clamp((px * dx + py * dy) / square) : 0;
          const d = Math.hypot(px - t * dx, py - t * dy);
          const r = r0 + (r1 - r0) * t;
          if (d > r + 0.6) continue;
          const force = (p0 + (p1 - p0) * t) * (1 - soft(r * 0.42, r + 0.55, d));
          const k = y * width + x;
          if (force > pressure[k]) {
            if (pressure[k] === 0) touched.push(k);
            pressure[k] = force;
          }
        }
      }
    }
    const blue = bytes[a * POINT_BYTES + 14] > 0;
    const [red, green, sky] = blue ? SKY : GRAPHITE;
    for (const k of touched) {
      const x = k % width;
      const y = (k / width) | 0;
      const grain = paper[(y % TOOTH_SIZE) * TOOTH_SIZE + (x % TOOTH_SIZE)] / 255;
      const alpha = cover(pressure[k], grain);
      pressure[k] = 0;
      const rest = 1 - alpha;
      picture[4 * k] = red * alpha + picture[4 * k] * rest;
      picture[4 * k + 1] = green * alpha + picture[4 * k + 1] * rest;
      picture[4 * k + 2] = sky * alpha + picture[4 * k + 2] * rest;
      picture[4 * k + 3] = alpha + picture[4 * k + 3] * rest;
    }
  }

  const out = new Uint8ClampedArray(width * height * 4);
  for (let k = 0; k < width * height; k++) {
    const alpha = picture[4 * k + 3];
    if (alpha <= 0) continue;
    out[4 * k] = picture[4 * k] / alpha;
    out[4 * k + 1] = picture[4 * k + 1] / alpha;
    out[4 * k + 2] = picture[4 * k + 2] / alpha;
    out[4 * k + 3] = alpha * 255;
  }
  return out;
}
