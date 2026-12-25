//
//  iamngoni.dev
//  perch.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The eagle while it sits: the same bearing as the stone birds of Great Zimbabwe, but with feathers. */
import { both, outline } from "../shape";
import { Sheet } from "../sheet";
import { spline } from "../stones";

export interface PerchPose {
  /** Where its feet are, and how high its crown is above them. */
  x: number;
  y: number;
  size: number;
  /** 1 sits facing right, -1 left. */
  head?: 1 | -1;
  /** It looks back over its shoulder. */
  back?: boolean;
  /** It leans forward to take off, from 0 to 1. */
  crouch?: number;
}

type Point = readonly [number, number];

/** Seen from the side, looking right. Its feet are at 0 and its crown is at 1. */
const BODY: readonly Point[] = [
  [-0.03, 0.9],
  [-0.07, 0.8],
  [-0.115, 0.71],
  [-0.175, 0.61],
  [-0.24, 0.48],
  [-0.305, 0.345],
  [-0.385, 0.21],
  [-0.47, 0.1],
];
const TAIL: readonly Point[] = [
  [-0.4, 0.17],
  [-0.53, 0.07],
  [-0.645, -0.005],
  [-0.6, -0.035],
  [-0.45, 0.02],
  [-0.29, 0.07],
];
const FRONT: readonly Point[] = [
  [0.165, 0.79],
  [0.175, 0.7],
  [0.215, 0.59],
  [0.238, 0.46],
  [0.222, 0.33],
  [0.165, 0.215],
  [0.105, 0.12],
  [0.075, 0.055],
];
/** The front edge of the folded wing, from the shoulder to its tip. */
const WING: readonly Point[] = [
  [0.03, 0.735],
  [0.105, 0.665],
  [0.135, 0.56],
  [0.115, 0.43],
  [0.03, 0.31],
  [-0.1, 0.215],
  [-0.27, 0.13],
  [-0.47, 0.055],
];
const HEAD: readonly Point[] = [
  [-0.03, 0.9],
  [-0.005, 0.955],
  [0.05, 0.99],
  [0.115, 0.985],
  [0.165, 0.945],
];
const BEAK: readonly Point[] = [
  [0.165, 0.945],
  [0.225, 0.93],
  [0.268, 0.885],
  [0.27, 0.825],
  [0.243, 0.858],
  [0.195, 0.862],
  [0.16, 0.85],
];

/** A soft curve through some points, as `n` of them. */
function soften(points: readonly Point[], n: number): Point[] {
  const way = [0];
  for (let i = 1; i < points.length; i++) {
    way.push(way[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  const x = spline(way, points.map((p) => p[0]));
  const y = spline(way, points.map((p) => p[1]));
  return Array.from({ length: n }, (_, i): Point => {
    const t = (way[way.length - 1] * i) / (n - 1);
    return [x(t), y(t)];
  });
}

/** Draws it. Gives the outline that hides what lies behind it. */
export function drawPerched(sheet: Sheet, pose: PerchPose): number[][] {
  const { x, y, size, head = 1, back = false, crouch = 0 } = pose;
  const random = sheet.random;
  const thick = Math.min(1.25, Math.max(0.66, size / 105));
  const lean = -0.42 * crouch;
  const [c, s] = [Math.cos(lean), Math.sin(lean)];
  const put = ([px, py]: Point): [number, number] => {
    const low = py * (1 - 0.14 * crouch);
    return [x + head * (px * c - low * s) * size, y - (px * s + low * c) * size];
  };
  // When it looks back, the head turns round its own middle
  const turned = ([px, py]: Point): Point => (back ? [0.115 - px, py + 0.004] : [px, py]);
  const path = (points: readonly Point[]) => points.flatMap(put);
  const draw = (points: readonly Point[], width: number, press: number, at = 0.2, rest = {}) =>
    sheet.line(path(points), {
      width: width * thick,
      press: Math.min(1, press * random.uniform(0.9, 1.08)),
      wobble: 0.35,
      rise: 0.08,
      fall: 0.2,
      least: 0.45,
      step: 2.5,
      at,
      lasts: 0.12,
      ...rest,
    });

  const spine = soften(BODY, 26);
  const tail = soften(TAIL.slice(0, 3), 12);
  const under = soften(TAIL.slice(3), 12);
  const front = soften(FRONT, 26);
  const wing = soften(WING, 34);
  const crown = soften(HEAD.map(turned), 14);
  const beak = soften(BEAK.map(turned).slice(0, 4), 10);
  const jaw = soften(BEAK.map(turned).slice(3), 8);

  draw(crown, 1.7, 0.92, 0);
  draw(beak, 1.7, 0.95, 0.06);
  draw(jaw, 1.3, 0.86, 0.1);
  draw(back ? [turned([0.16, 0.85]), [-0.075, 0.79]] : [[0.16, 0.85], [0.165, 0.79]], 1.2, 0.6, 0.1);
  if (back) draw([[0.12, 0.92], [0.155, 0.86], [0.165, 0.79]], 1.5, 0.84, 0.1);
  draw(spine, 1.75, 0.92, 0.12);
  draw(front, 1.6, 0.84, 0.16);
  draw(wing, 1.5, 0.86, 0.24);
  for (const side of [tail, under]) draw(side, 1.5, 0.86, 0.3);
  draw([TAIL[2], [-0.63, -0.03], TAIL[3]], 1.6, 0.86, 0.36);

  // Its eye under a stern brow, the mouth, and the dark tip of the beak
  const eye = turned([0.13, 0.905]);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    draw([[eye[0] + 0.017 * Math.cos(a), eye[1] + 0.017 * Math.sin(a)], [eye[0] + 0.017 * Math.cos(a + 1.1), eye[1] + 0.017 * Math.sin(a + 1.1)]], 1.5, 1, 0.14, { wobble: 0.05, step: 1 });
  }
  draw([turned([0.085, 0.936]), turned([0.13, 0.931]), turned([0.172, 0.916])], 1.6, 0.95, 0.15);
  draw([turned([0.105, 0.868]), turned([0.16, 0.872]), turned([0.225, 0.872])], 1.2, 0.8, 0.15);
  for (let i = 0; i < 4; i++) {
    draw([turned([0.236 + 0.01 * i, 0.905 - 0.012 * i]), turned([0.25 + 0.006 * i, 0.862 - 0.008 * i])], 1.3, 0.8, 0.16, { step: 1.5 });
  }

  // Feathers: short on the head and the neck, in rows on the shoulder, long towards the tip of the wing
  const at = (row: readonly Point[], t: number): Point => row[Math.round(t * (row.length - 1))];
  const between = (t: number, across: number): Point => {
    const [a, b] = [at(spine, t), at(wing, t)];
    return [a[0] + (b[0] - a[0]) * across, a[1] + (b[1] - a[1]) * across];
  };
  for (let i = 0; i < 30; i++) {
    const [px, py] = turned([random.uniform(-0.01, 0.12), random.uniform(0.86, 0.975)]);
    const way = back ? 1 : -1;
    draw([[px, py], [px + way * random.uniform(0.02, 0.04), py - random.uniform(0.012, 0.035)]], 1.05, 0.42, 0.3, { fall: 0.4 });
  }
  for (let i = 0; i < 34; i++) {
    const t = random.next();
    const px = -0.05 + 0.2 * random.next() - 0.03 * (1 - t);
    const py = 0.72 + 0.15 * t;
    draw([[px, py], [px - random.uniform(0.005, 0.02), py - random.uniform(0.04, 0.075)]], 1.15, 0.36 + 0.24 * (px < 0.03 ? 1 : 0), 0.34, { fall: 0.4 });
  }
  for (let row = 0; row < 5; row++) {
    const n = 5 + row;
    for (let i = 0; i < n; i++) {
      const t = 0.08 + 0.1 * row;
      const across = (i + 0.5 * (row % 2) + 0.3) / n;
      if (across > 0.96) continue;
      const [px, py] = between(t, across);
      const w = 0.036 + 0.003 * row;
      draw([[px - w * 0.8, py + 0.004], [px - w * 0.55, py - w * 0.9], [px + 0.002, py - w * 1.18], [px + w * 0.6, py - w * 0.62], [px + w * 0.75, py + 0.01]], 1.05, 0.56, 0.42 + 0.02 * row, { step: 2 });
      for (let k = 0; k < 2; k++) {
        const o = random.uniform(-0.5, 0.45) * w;
        draw([[px + o, py + 0.012], [px + o - 0.006, py - w * 0.8]], 1.15, 0.4 + 0.22 * (1 - across), 0.5, { fall: 0.4, step: 2 });
      }
    }
  }
  for (let i = 0; i < 11; i++) {
    // The long ones lie over each other like the slats of a fan
    const across = 0.06 + (0.9 * i) / 10;
    const a = between(0.52 + 0.05 * Math.sin(across * Math.PI), across);
    const b = between(0.78, 0.1 + 0.8 * across);
    const end = 0.93 + 0.07 * (1 - across);
    const tip = between(end, across);
    draw([a, b, tip], 1.35, 0.7, 0.52, { fall: 0.1, least: 0.5 });
    for (let k = 0; k < 4; k++) {
      const u = random.uniform(0.54, 0.86);
      const v = across + random.uniform(-0.04, 0.05);
      if (v > 0.97) continue;
      draw([between(u, v), between(Math.min(0.99, u + random.uniform(0.06, 0.13)), v + 0.01)], 1.3, 0.34 + 0.34 * (1 - across), 0.6, { fall: 0.35 });
    }
  }
  for (let i = 0; i < 5; i++) {
    const t = (i + 0.5) / 5;
    draw([[-0.42 - 0.01 * i, 0.15 - 0.09 * t], [-0.535, 0.066 - 0.062 * t], [-0.632, 0.0 - 0.03 * t]], 1.15, 0.6, 0.62);
    draw([[-0.5, 0.09 - 0.075 * t], [-0.6, 0.02 - 0.042 * t]], 1.4, 0.44, 0.66, { fall: 0.4 });
  }

  // The chest is lit: only short marks, more of them towards the wing and below
  for (let i = 0; i < 46; i++) {
    const t = random.uniform(0.06, 0.97);
    const [ex, ey] = at(front, t);
    const into = random.uniform(0.012, 0.11) * (0.5 + t);
    const px = ex - into;
    draw([[px, ey], [px - 0.012, ey - random.uniform(0.022, 0.05)]], 1.15, 0.26 + 2.4 * into, 0.68, { fall: 0.45, step: 2 });
  }
  const belly = outline(path([...wing.slice(8), ...[...front].reverse().slice(0, 16)]));
  sheet.hatch(both(belly, outline(path([[-0.4, 0.3], [0.3, 0.3], [0.3, 0], [-0.4, 0]]))), {
    angle: head > 0 ? -58 : 58,
    gap: 3.4 * thick,
    press: 0.5,
    width: 1.5 * thick,
    inset: 0.8,
    when: 0.74,
    lasts: 0.02,
  });

  // Its legs and claws
  for (const [px, k] of [
    [-0.035, 0.8],
    [0.055, 1],
  ]) {
    draw([[px - 0.026, 0.1], [px - 0.018, 0.03], [px - 0.03, 0.004]], 1.4, 0.8 * k, 0.8);
    draw([[px + 0.028, 0.1], [px + 0.018, 0.035], [px + 0.03, 0.012]], 1.4, 0.8 * k, 0.8);
    for (const toe of [-0.05, 0.03, 0.075]) {
      draw([[px, 0.03], [px + toe * 0.7, 0.022], [px + toe, -0.012]], 1.7, 0.9 * k, 0.84, { step: 1.5 });
    }
  }

  const low: Point[] = [[0.09, 0], [-0.07, 0]];
  const whole = [...crown, ...beak, ...jaw, ...(back ? [turned([0.16, 0.85]), [-0.07, 0.8] as Point] : [])];
  return [path(whole), path([...spine, ...tail, ...under, ...low, ...[...front].reverse(), [0.06, 0.9]])];
}
