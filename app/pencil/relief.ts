//
//  iamngoni.dev
//  relief.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Makes a flat outline round. It works on a small grid of one unit per cell: how far a cell is from
 * the edge says how high the stone is there, and the slope says how much light it gets.
 */
import { clamp, type Field } from "./field";
import type { Box } from "./shape";

const LIGHT = (() => {
  const [x, y, z] = [0.72, -0.42, 0.55];
  const d = Math.hypot(x, y, z);
  return [x / d, y / d, z / d] as const;
})();

export class Grid {
  readonly values: Float32Array;

  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;

  constructor(left: number, top: number, width: number, height: number) {
    this.left = left;
    this.top = top;
    this.width = width;
    this.height = height;
    this.values = new Float32Array(width * height);
  }

  static over([x0, y0, x1, y1]: Box): Grid {
    const left = Math.floor(x0);
    const top = Math.floor(y0);
    return new Grid(left, top, Math.ceil(x1) - left, Math.ceil(y1) - top);
  }

  /** Gives every cell inside a closed outline (x, y, x, y ...) the value 1. */
  fill(points: ArrayLike<number>): this {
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
        if (to > from) this.values.fill(1, j * this.width + from, j * this.width + to);
      }
    }
    return this;
  }

  map(change: (value: number, x: number, y: number, index: number) => number): this {
    for (let j = 0, k = 0; j < this.height; j++) {
      for (let i = 0; i < this.width; i++, k++) {
        this.values[k] = change(this.values[k], this.left + i, this.top + j, k);
      }
    }
    return this;
  }

  blur(spread: number): this {
    const { width: w, height: h, values } = this;
    const reach = Math.ceil(spread * 2.5);
    const weights: number[] = [];
    let sum = 0;
    for (let k = -reach; k <= reach; k++) {
      weights.push(Math.exp(-(k * k) / (2 * spread * spread)));
      sum += weights[k + reach];
    }
    const other = new Float32Array(values.length);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        let v = 0;
        for (let k = -reach; k <= reach; k++) {
          v += weights[k + reach] * values[j * w + clamp(i + k, 0, w - 1)];
        }
        other[j * w + i] = v / sum;
      }
    }
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        let v = 0;
        for (let k = -reach; k <= reach; k++) {
          v += weights[k + reach] * other[clamp(j + k, 0, h - 1) * w + i];
        }
        values[j * w + i] = v / sum;
      }
    }
    return this;
  }

  /** How far every filled cell is from the edge, up to `most`. */
  private depth(most: number): Float32Array {
    const { width: w, height: h, values } = this;
    const d = new Float32Array(values.length);
    const near = (i: number, j: number) => (i < 0 || j < 0 || i >= w || j >= h ? 0 : d[j * w + i]);
    for (let j = 0, k = 0; j < h; j++) {
      for (let i = 0; i < w; i++, k++) {
        if (values[k] <= 0.5) continue;
        d[k] = Math.min(
          most,
          near(i - 1, j) + 1,
          near(i, j - 1) + 1,
          near(i - 1, j - 1) + 1.414,
          near(i + 1, j - 1) + 1.414,
        );
      }
    }
    for (let j = h - 1, k = w * h - 1; j >= 0; j--) {
      for (let i = w - 1; i >= 0; i--, k--) {
        if (values[k] <= 0.5) continue;
        d[k] = Math.min(
          d[k],
          near(i + 1, j) + 1,
          near(i, j + 1) + 1,
          near(i + 1, j + 1) + 1.414,
          near(i - 1, j + 1) + 1.414,
        );
      }
    }
    return d;
  }

  /** The filled cells as a round stone in the light: how dark each one is. */
  round(deep: number, base: number): this {
    const { width: w, height: h, values } = this;
    const depth = this.depth(deep);
    const high = new Grid(this.left, this.top, w, h);
    for (let k = 0; k < depth.length; k++) {
      const t = 1 - depth[k] / deep;
      high.values[k] = Math.sqrt(clamp(1 - t * t)) * deep;
    }
    high.blur(1.6);
    const z = high.values;
    for (let j = 0, k = 0; j < h; j++) {
      for (let i = 0; i < w; i++, k++) {
        if (values[k] <= 0.5) {
          values[k] = 0;
          continue;
        }
        const gx = (z[j * w + Math.min(w - 1, i + 1)] - z[j * w + Math.max(0, i - 1)]) / 2;
        const gy = (z[Math.min(h - 1, j + 1) * w + i] - z[Math.max(0, j - 1) * w + i]) / 2;
        const lit = (-gx * LIGHT[0] - gy * LIGHT[1] + LIGHT[2]) / Math.hypot(gx, gy, 1);
        values[k] = clamp(base + 0.78 - 0.92 * lit);
      }
    }
    return this;
  }

  at(x: number, y: number): number {
    const i = Math.floor(x - this.left);
    const j = Math.floor(y - this.top);
    return i < 0 || j < 0 || i >= this.width || j >= this.height ? 0 : this.values[j * this.width + i];
  }

  get field(): Field {
    return (x, y) => this.at(x, y);
  }
}
