//
//  iamngoni.dev
//  shape.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Shapes for the slanting strokes. A shape only has to answer one question: which parts of a
 * straight line lie inside it? So shapes can be cut out of each other without any geometry library.
 */

/** Left, top, right, bottom. */
export type Box = readonly [number, number, number, number];

export interface Shape {
  bounds: Box;
  /** Pairs of distances along the line from (px, py) in the direction (ux, uy): in, out, in, out. */
  cut(px: number, py: number, ux: number, uy: number): number[];
}

/** One or more closed outlines (x, y, x, y ...). An outline inside another one is a hole. */
export function outline(...rings: ArrayLike<number>[]): Shape {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const ring of rings) {
    for (let i = 0; i < ring.length; i += 2) {
      x0 = Math.min(x0, ring[i]);
      x1 = Math.max(x1, ring[i]);
      y0 = Math.min(y0, ring[i + 1]);
      y1 = Math.max(y1, ring[i + 1]);
    }
  }

  return {
    bounds: [x0, y0, x1, y1],
    cut(px, py, ux, uy) {
      const cuts: number[] = [];
      for (const ring of rings) {
        const n = ring.length;
        let ax = ring[n - 2] - px;
        let ay = ring[n - 1] - py;
        let a = ux * ay - uy * ax;
        for (let i = 0; i < n; i += 2) {
          const bx = ring[i] - px;
          const by = ring[i + 1] - py;
          const b = ux * by - uy * bx;
          if (a > 0 !== b > 0) {
            const f = a / (a - b);
            cuts.push((ax + (bx - ax) * f) * ux + (ay + (by - ay) * f) * uy);
          }
          ax = bx;
          ay = by;
          a = b;
        }
      }
      return cuts.sort((a, b) => a - b);
    },
  };
}

export function box(x0: number, y0: number, x1: number, y1: number): Shape {
  return outline([x0, y0, x1, y0, x1, y1, x0, y1]);
}

type Rule = (inA: boolean, inB: boolean) => boolean;

function combine(a: number[], b: number[], rule: Rule): number[] {
  const out: number[] = [];
  let i = 0;
  let j = 0;
  let inside = false;
  while (i < a.length || j < b.length) {
    const x = j >= b.length || (i < a.length && a[i] <= b[j]) ? a[i++] : b[j++];
    const now = rule((i & 1) === 1, (j & 1) === 1);
    if (now !== inside) {
      if (out.length && out[out.length - 1] === x && !now) out.pop();
      else out.push(x);
      inside = now;
    }
  }
  return out;
}

/** What lies in both shapes. */
export function both(a: Shape, b: Shape): Shape {
  const [ax0, ay0, ax1, ay1] = a.bounds;
  const [bx0, by0, bx1, by1] = b.bounds;
  return {
    bounds: [Math.max(ax0, bx0), Math.max(ay0, by0), Math.min(ax1, bx1), Math.min(ay1, by1)],
    cut: (px, py, ux, uy) =>
      combine(a.cut(px, py, ux, uy), b.cut(px, py, ux, uy), (p, q) => p && q),
  };
}

/** What lies in either of them. */
export function either(a: Shape, b: Shape): Shape {
  const [ax0, ay0, ax1, ay1] = a.bounds;
  const [bx0, by0, bx1, by1] = b.bounds;
  return {
    bounds: [Math.min(ax0, bx0), Math.min(ay0, by0), Math.max(ax1, bx1), Math.max(ay1, by1)],
    cut: (px, py, ux, uy) =>
      combine(a.cut(px, py, ux, uy), b.cut(px, py, ux, uy), (p, q) => p || q),
  };
}

/** The first shape without what the second one covers. */
export function without(a: Shape, b: Shape): Shape {
  return {
    bounds: a.bounds,
    cut: (px, py, ux, uy) =>
      combine(a.cut(px, py, ux, uy), b.cut(px, py, ux, uy), (p, q) => p && !q),
  };
}

/** Whether a point lies inside a shape. */
export function holds(shape: Shape, x: number, y: number): boolean {
  const cuts = shape.cut(x, y, 1, 0);
  for (let i = 0; i + 1 < cuts.length; i += 2) if (cuts[i] <= 0 && cuts[i + 1] > 0) return true;
  return false;
}
