//
//  iamngoni.dev
//  field.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Fields give a number for every point of the paper: how dark a drawing should be there.
 * They are functions, not pictures, so they cost nothing where nothing is drawn.
 */
import { Random } from "./random";

export type Field = (x: number, y: number) => number;

export const clamp = (value: number, low = 0, high = 1) =>
  value < low ? low : value > high ? high : value;

/** Goes softly from 0 at `from` to 1 at `to`. */
export function ease(from: number, to: number, x: number): number {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
}

/** The value of a curve between its known points. `xs` must rise. */
export function between(x: number, xs: ArrayLike<number>, ys: ArrayLike<number>): number {
  const last = xs.length - 1;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[last]) return ys[last];

  let low = 0;
  let high = last;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (xs[middle] <= x) low = middle;
    else high = middle;
  }
  const f = (x - xs[low]) / (xs[high] - xs[low] || 1);
  return ys[low] + (ys[high] - ys[low]) * f;
}

const TILE = 256;
const CELLS = 2; // cells of the tile for one unit of blur
let tile: Float32Array | null = null;

/** One piece of soft random patches that repeats without a seam. Every cloud is a view of it. */
function softTile(): Float32Array {
  if (tile) return tile;

  const random = new Random(20261225);
  let from = new Float32Array(TILE * TILE);
  for (let i = 0; i < from.length; i++) from[i] = random.normal();

  const reach = CELLS * 3;
  const weights: number[] = [];
  for (let k = -reach; k <= reach; k++) weights.push(Math.exp(-(k * k) / (2 * CELLS * CELLS)));

  for (const step of [1, TILE]) {
    const to = new Float32Array(TILE * TILE);
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        let sum = 0;
        for (let k = -reach; k <= reach; k++) {
          const index =
            step === 1
              ? y * TILE + ((x + k + TILE) & (TILE - 1))
              : ((y + k + TILE) & (TILE - 1)) * TILE + x;
          sum += from[index] * weights[k + reach];
        }
        to[y * TILE + x] = sum;
      }
    }
    from = to;
  }

  let square = 0;
  for (let i = 0; i < from.length; i++) square += from[i] * from[i];
  const scale = 1 / Math.sqrt(square / from.length);
  for (let i = 0; i < from.length; i++) from[i] *= scale;
  tile = from;
  return from;
}

/** How wide a patch is: one number, or [up, across]. */
export type PatchSize = number | readonly [number, number];

/**
 * Soft random patches between 0 and 1, where every value is as common as any other.
 * Several sizes lie over each other; without weights each one counts less than the one before.
 */
export function cloud(seed: number, sizes: readonly PatchSize[], weights?: readonly number[]): Field {
  const values = softTile();
  const random = new Random(seed * 7919 + 13);
  let square = 0;
  const layers = sizes.map((size, i) => {
    const [up, across] = typeof size === "number" ? [size, size] : size;
    const weight = weights ? weights[i] : 1 / (i + 1);
    square += weight * weight;
    return {
      weight,
      kx: CELLS / across,
      ky: CELLS / up,
      ox: random.uniform(0, TILE) + TILE * 64,
      oy: random.uniform(0, TILE) + TILE * 64,
    };
  });
  const scale = 1 / Math.sqrt(square);

  return (x, y) => {
    let sum = 0;
    for (const layer of layers) {
      const u = x * layer.kx + layer.ox;
      const v = y * layer.ky + layer.oy;
      const i = Math.floor(u);
      const j = Math.floor(v);
      const fx = u - i;
      const fy = v - j;
      const x0 = i & (TILE - 1);
      const x1 = (i + 1) & (TILE - 1);
      const y0 = (j & (TILE - 1)) * TILE;
      const y1 = ((j + 1) & (TILE - 1)) * TILE;
      const top = values[y0 + x0] * (1 - fx) + values[y0 + x1] * fx;
      const low = values[y1 + x0] * (1 - fx) + values[y1 + x1] * fx;
      sum += layer.weight * (top * (1 - fy) + low * fy);
    }
    const z = sum * scale;
    return 1 / (1 + Math.exp(-0.07056 * z * z * z - 1.5976 * z));
  };
}

/** Marks places on the paper, one bit of information for each unit. */
export class Mask {
  private readonly cells: Uint8Array;

  readonly width: number;
  readonly height: number;
  private readonly left: number;
  private readonly top: number;

  constructor(width: number, height: number, left = 0, top = 0) {
    this.width = width;
    this.height = height;
    this.left = left;
    this.top = top;
    this.cells = new Uint8Array(width * height);
  }

  has(x: number, y: number): boolean {
    const i = Math.floor(x - this.left);
    const j = Math.floor(y - this.top);
    if (i < 0 || j < 0 || i >= this.width || j >= this.height) return false;
    return this.cells[j * this.width + i] === 1;
  }

  disc(cx: number, cy: number, radius: number): void {
    const x0 = Math.max(0, Math.floor(cx - this.left - radius));
    const x1 = Math.min(this.width - 1, Math.ceil(cx - this.left + radius));
    const y0 = Math.max(0, Math.floor(cy - this.top - radius));
    const y1 = Math.min(this.height - 1, Math.ceil(cy - this.top + radius));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 + this.left - cx;
        const dy = y + 0.5 + this.top - cy;
        if (dx * dx + dy * dy < radius * radius) this.cells[y * this.width + x] = 1;
      }
    }
  }

  /** Marks the inside of a closed outline given as x, y, x, y and so on. */
  outline(points: ArrayLike<number>): void {
    const n = points.length >> 1;
    for (let j = 0; j < this.height; j++) {
      const y = j + 0.5 + this.top;
      const cuts: number[] = [];
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n;
        const y0 = points[2 * i + 1];
        const y1 = points[2 * k + 1];
        if (y0 > y === y1 > y) continue;
        cuts.push(points[2 * i] + ((y - y0) / (y1 - y0)) * (points[2 * k] - points[2 * i]));
      }
      cuts.sort((a, b) => a - b);
      for (let c = 0; c + 1 < cuts.length; c += 2) {
        const from = Math.max(0, Math.round(cuts[c] - this.left));
        const to = Math.min(this.width, Math.round(cuts[c + 1] - this.left));
        if (to > from) this.cells.fill(1, j * this.width + from, j * this.width + to);
      }
    }
  }
}
