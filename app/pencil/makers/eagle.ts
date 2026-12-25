//
//  iamngoni.dev
//  eagle.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * One of the stone birds, alive. The eagle is built from a few joints and feathers in space and is
 * drawn from front to back: whatever lies behind something else is left out.
 */
import { clamp } from "../field";
import { spline } from "../stones";
import { Sheet } from "../sheet";

type Vec = readonly [number, number, number];

const add = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const mix = (a: Vec, b: Vec, t: number): Vec => add(a, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t);
const unit = (a: Vec): Vec => {
  const d = Math.hypot(...a) || 1;
  return [a[0] / d, a[1] / d, a[2] / d];
};
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const RAD = Math.PI / 180;

export interface EaglePose {
  x: number;
  y: number;
  /** Half its wingspan. */
  size: number;
  /** How far it flies towards us, how far we look at it from below, and how it leans into a turn. */
  yaw?: number;
  pitch?: number;
  bank?: number;
  /** 1 flies to the right, -1 to the left. */
  head?: 1 | -1;
  /** The angle of the arm, of the hand against it, and how far the hand is drawn back. */
  lift?: number;
  bend?: number;
  fold?: number;
  /** How far the whole bird is turned on the paper: above 0 its beak points up. */
  tilt?: number;
  /** How far its legs reach out for something to stand on, from 0 to 1. */
  legs?: number;
  /** How wide the tail is spread. */
  fan?: number;
}

/** The angles of the wings at a moment of a beat, 0 to 1. */
export function beat(t: number): { lift: number; bend: number; fold: number } {
  const a = Math.PI * 2 * t;
  return {
    lift: 14 + 40 * Math.cos(a),
    bend: -22 + 26 * Math.cos(a - 1.05),
    fold: 10 + 24 * Math.max(0, Math.sin(a - Math.PI)),
  };
}

interface Stroke {
  path: number[];
  width: number;
  press: number;
}

interface Part {
  strokes: Stroke[];
  /** The outlines that hide what lies behind them. */
  shapes: number[][];
}

function inside(points: readonly number[], x: number, y: number): boolean {
  let odd = false;
  const n = points.length;
  for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
    const yi = points[i + 1];
    const yj = points[j + 1];
    if (yi > y !== yj > y && x < points[i] + ((points[j] - points[i]) * (y - yi)) / (yj - yi)) odd = !odd;
  }
  return odd;
}

/** Draws it. Gives the outlines that hide what lies behind it. */
export function drawEagle(sheet: Sheet, pose: EaglePose): number[][] {
  const { x, y, size: k, yaw = 28, pitch = 16, bank = 0, head = 1 } = pose;
  const { lift = 20, bend = -6, fold = 8, tilt = 0, legs = 0, fan = 1 } = pose;
  const random = sheet.random;
  const thick = clamp(k / 105, 0.62, 1.25);
  const [cy, sy, cp, sp, cb, sb] = [
    Math.cos(yaw * RAD),
    Math.sin(yaw * RAD),
    Math.cos(pitch * RAD),
    Math.sin(pitch * RAD),
    Math.cos(bank * RAD),
    Math.sin(bank * RAD),
  ];
  const [ct, st] = [Math.cos(tilt * RAD), Math.sin(tilt * RAD)];
  const see = ([px, py, pz]: Vec): [number, number] => {
    const v = py * cb - pz * sb;
    const w = py * sb + pz * cb;
    const across = px * cy + v * sy;
    const away = -px * sy + v * cy;
    const high = w * cp - away * sp;
    return [x + head * (across * ct - high * st) * k, y - (across * st + high * ct) * k];
  };
  const path = (points: readonly Vec[]) => points.flatMap(see);

  const wing = (side: 1 | -1): Part => {
    const strokes: Stroke[] = [];
    const shapes: number[][] = [];
    const put = (points: readonly Vec[], width: number, press: number) =>
      strokes.push({ path: path(points), width, press });
    const a = lift * RAD;
    const b = (lift + bend) * RAD;
    const f = fold * RAD;
    const shoulder: Vec = [0.1, side * 0.075, 0.045];
    const arm: Vec = [0.16, side * Math.cos(a) * 0.4, Math.sin(a) * 0.4];
    const wrist = add(shoulder, arm);
    const out = unit([-0.22 - Math.sin(f), side * Math.cos(b) * Math.cos(f), Math.sin(b) * Math.cos(f)]);
    const back = unit([-1, side * 0.1, -0.1 + 0.1 * Math.sin(a)]);
    const tip = add(wrist, out, 0.3);
    const up = cross(out, back);

    const feather = (root: Vec, d: Vec, long: number, wide: number, hand: boolean, t: number) => {
      const m = unit(cross(d, up));
      const at = (along: number, across: number) => add(add(root, d, long * along), m, wide * across);
      const near: Vec[] = [];
      const far: Vec[] = [];
      for (let i = 0; i < 9; i++) {
        const u = i / 8;
        const h = Math.min(1, 0.55 + u * 1.2, Math.sqrt((1 - u) / 0.16));
        near.push(at(u, h));
        far.push(at(u, -h));
      }
      const pn = path(near);
      const pf = path(far);
      const loop = [...pn];
      for (let i = pf.length - 2; i >= 0; i -= 2) loop.push(pf[i], pf[i + 1]);
      shapes.push(loop);
      strokes.push({ path: pf.slice(4), width: 1.15, press: 0.62 });
      put([at(0.9, 0.75), at(0.985, 0.3), at(1, 0), at(0.985, -0.3), at(0.9, -0.75)], 1.35, 0.8);
      if (t > 0.9 && hand) strokes.push({ path: pn.slice(2), width: 1.4, press: 0.86 });
      const n = Math.max(2, Math.floor(Math.hypot(pn[8] - pf[8], pn[9] - pf[9]) / 2));
      const dark = hand ? 0.55 : 0.42;
      for (let j = 0; j < n; j++) {
        const v = ((j + 0.5) / n) * 2 - 1;
        put(
          [
            at((hand ? 0.5 : 0.62) + random.uniform(-0.1, 0.06), v * 0.9),
            at(0.97 - 0.05 * Math.abs(v), v * 0.72),
          ],
          1.5,
          dark * random.uniform(0.8, 1.25),
        );
      }
    };
    for (let i = 0; i < 9; i++) {
      // On the arm they are broad and close together
      const t = (i + 0.2) / 9;
      const root = add(add(shoulder, arm, t), back, 0.03);
      feather(root, unit(add(back, out, 0.1 * t)), 0.405 + 0.05 * Math.sin(t * Math.PI), 0.054, false, t);
    }
    for (let i = 0; i < 9; i++) {
      // On the hand they are long fingers that spread
      const t = i / 8;
      const w = Math.pow(1 - t, 1.15);
      const d = unit(add([back[0] * w, back[1] * w, back[2] * w], out, 0.12 + t));
      const long = 0.43 + 0.25 * Math.sin((t * 0.82 + 0.12) * Math.PI * 0.62);
      feather(add(wrist, out, 0.22 * t), d, long, 0.045 - 0.013 * t, true, t);
    }

    const lead: Vec[] = [
      add(shoulder, [0.03, 0, 0]),
      add(mix(shoulder, wrist, 0.5), [0.035, 0, 0.01]),
      add(wrist, [0.02, 0, 0]),
      add(add(wrist, out, 0.2), [0.006, 0, 0]),
      tip,
    ];
    put(lead, 1.8, 0.95);
    put(
      lead.map((p) => add(p, back, 0.055)),
      1,
      0.46,
    );
    const drop = see(add([0, 0, 0], back, 0.03));
    const zero = see([0, 0, 0]);
    for (const [row, press] of [
      [0.115, 0.5],
      [0.2, 0.45],
      [0.28, 0.36],
    ]) {
      // Small feathers over the big ones
      const line: Vec[] = [];
      for (let i = 0; i < 7; i++) line.push(add(mix(shoulder, wrist, 0.02 + (0.98 * i) / 6), back, row));
      for (const t of [0.08, 0.16, 0.24]) line.push(add(add(wrist, out, t), back, row * (1 - t * 1.6)));
      const q = line.map(see);
      for (let i = 0; i + 1 < q.length; i++) {
        const mx = (q[i][0] + q[i + 1][0]) / 2 + drop[0] - zero[0];
        const my = (q[i][1] + q[i + 1][1]) / 2 + drop[1] - zero[1];
        strokes.push({ path: [...q[i], mx, my, ...q[i + 1]], width: 1, press });
      }
    }
    for (let i = 0; i < 34; i++) {
      // Down along the front edge
      const from = add(mix(shoulder, wrist, random.uniform(0.04, 0.96)), back, random.uniform(0.03, 0.1));
      const to = add(add(from, back, random.uniform(0.022, 0.045)), arm, random.normal(0, 0.02));
      put([from, to], 1.05, 0.44);
    }
    shapes.push(
      path([...lead, add(tip, back, 0.02), add(wrist, back, 0.2), add(shoulder, back, 0.3)]),
    );
    return { strokes, shapes };
  };

  const front: 1 | -1 = Math.sin(yaw * RAD) < 0 ? 1 : -1;
  const done: number[][] = [];
  const parts = [wing(front), bodyOf(see, k, random), tailOf(path, random, fan), wing(front === 1 ? -1 : 1)];
  if (legs > 0) parts.splice(1, 0, legsOf(path, legs));
  for (const part of parts) {
    const layer = new Sheet(1);
    layer.random.next();
    for (const { path: line, width, press } of part.strokes) {
      layer.line(line, {
        width: width * thick,
        press: Math.min(1, press),
        wobble: 0.45,
        rise: 0.1,
        fall: 0.25,
        least: 0.4,
        step: 1.5,
        at: 0,
        lasts: 1,
      });
    }
    layer.hide((px, py) => done.some((shape) => inside(shape, px, py)));
    sheet.join(layer);
    done.push(...part.shapes);
  }
  return done;
}

/** Two legs with open claws. */
function legsOf(path: (points: readonly Vec[]) => number[], out: number): Part {
  const strokes: Stroke[] = [];
  for (const side of [-1, 1]) {
    const hip: Vec = [0.02, side * 0.05, -0.1];
    const foot = add(hip, [0.1 + 0.1 * out, side * 0.02, -0.12 - 0.1 * out]);
    for (const off of [-0.014, 0.014]) {
      strokes.push({ path: path([add(hip, [off * 1.8, 0, 0]), add(foot, [off, 0, 0])]), width: 1.5, press: 0.86 });
    }
    for (const [dx, dy] of [
      [0.07, 0.03],
      [0.075, -0.03],
      [-0.035, 0],
    ]) {
      strokes.push({ path: path([foot, add(foot, [dx * 0.7, dy, -0.012]), add(foot, [dx, dy * 1.2, -0.05])]), width: 1.7, press: 0.92 });
    }
  }
  return { strokes, shapes: [] };
}

/** The body with its head and beak. */
function bodyOf(
  see: (p: Vec) => [number, number],
  k: number,
  random: Sheet["random"],
): Part {
  const strokes: Stroke[] = [];
  const at = [-0.4, -0.3, -0.15, 0, 0.12, 0.22, 0.3, 0.36, 0.405, 0.43];
  const radius = spline(at, [0.04, 0.072, 0.112, 0.13, 0.134, 0.118, 0.098, 0.088, 0.07, 0.045]);
  const drop = spline(at, [0, -0.004, -0.012, -0.016, -0.01, 0.004, 0.016, 0.024, 0.022, 0.016]);
  const n = 34;
  const axis: [number, number][] = [];
  const rs: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = -0.4 + (0.83 * i) / (n - 1);
    axis.push(see([x, 0, drop(x)]));
    rs.push(radius(x) * k);
  }
  const along = axis.map((_, i): [number, number] => {
    const a = axis[Math.max(0, i - 1)];
    const b = axis[Math.min(n - 1, i + 1)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  });
  const up = along.map(([x, y]): [number, number] => (x > 0 ? [y, -x] : [-y, x]));
  const top = axis.map((p, i): [number, number] => [p[0] + up[i][0] * rs[i], p[1] + up[i][1] * rs[i]]);
  const low = axis.map((p, i): [number, number] => [p[0] - up[i][0] * rs[i], p[1] - up[i][1] * rs[i]]);
  const f = along[n - 1];
  const m = up[n - 1];
  const from = (p: readonly [number, number], a: number, b: number): [number, number] => [
    p[0] + f[0] * a * k + m[0] * b * k,
    p[1] + f[1] * a * k + m[1] * b * k,
  ];
  const end = axis[n - 1];
  const beak = [
    from(top[n - 1], 0.004, 0),
    from(end, 0.045, 0.03),
    from(end, 0.098, -0.012),
    from(end, 0.092, -0.06),
    from(end, 0.06, -0.026),
    from(low[n - 1], 0.008, 0.004),
  ];
  const put = (points: readonly (readonly [number, number])[], width: number, press: number) =>
    strokes.push({ path: points.flat() as number[], width, press });
  put(top, 1.7, 0.92);
  put(low, 1.5, 0.84);
  put(beak, 1.6, 0.95);
  put([beak[3], beak[4], from(axis[n - 3], 0, -0.012)], 1.1, 0.7);
  const eye = from(axis[n - 4], 0, 0.03);
  for (let i = 0; i < 8; i++) {
    const t = i * 0.8;
    const r = 0.012 * k;
    put(
      [
        [eye[0] + Math.cos(t) * r, eye[1] + Math.sin(t) * r],
        [eye[0] + Math.cos(t + 0.8) * r, eye[1] + Math.sin(t + 0.8) * r],
      ],
      1.5,
      1,
    );
  }
  for (let i = 3; i < 32; i++) {
    const a: [number, number] = [low[i][0] + up[i][0] * 0.012 * k, low[i][1] + up[i][1] * 0.012 * k];
    const long = rs[i] * random.uniform(0.45, 0.85);
    put(
      [
        [a[0] + 1.5, a[1]],
        [a[0] + up[i][0] * long - 0.03 * k, a[1] + up[i][1] * long],
      ],
      1.45,
      0.52 * random.uniform(0.8, 1.2),
    );
  }
  for (let i = 2; i < 31; i++) {
    // It is dark below and lighter along the back
    for (const [h0, h1, press] of [
      [-0.55, 0.15, 0.5],
      [0.1, 0.62, 0.34],
    ]) {
      const a = rs[i] * (h0 + random.normal(0, 0.08));
      const b = rs[i] * (h1 + random.normal(0, 0.08));
      put(
        [
          [axis[i][0] - up[i][0] * a + 0.02 * k, axis[i][1] - up[i][1] * a],
          [axis[i][0] - up[i][0] * b - 0.02 * k, axis[i][1] - up[i][1] * b],
        ],
        1.45,
        press * random.uniform(0.75, 1.2),
      );
    }
  }
  for (let j = 0; j < 12; j++) {
    const i = random.integer(12, 30);
    const h = rs[i] * random.uniform(-0.2, 0.7);
    const a: [number, number] = [axis[i][0] + up[i][0] * h, axis[i][1] + up[i][1] * h];
    put([a, from(a, -0.035, -0.012)], 1, 0.5);
  }
  const shape = [...top, ...beak, ...[...low].reverse()].flat();
  return { strokes, shapes: [shape] };
}

function tailOf(path: (points: readonly Vec[]) => number[], random: Sheet["random"], fan: number): Part {
  const strokes: Stroke[] = [];
  const shapes: number[][] = [];
  for (let i = 0; i < 6; i++) {
    const a = (-20 + 8 * i) * fan * RAD;
    const d: Vec = [-Math.cos(a), Math.sin(a), -0.06];
    const m: Vec = [Math.sin(a), Math.cos(a), 0];
    const long = 0.245 - 0.012 * Math.abs(i - 2.5);
    const root: Vec = [-0.375, 0.012 * (i - 2.5), -0.002];
    const at = (along: number, across: number) => add(add(root, d, long * along), m, 0.03 * across);
    const near: Vec[] = [];
    const far: Vec[] = [];
    for (let j = 0; j < 7; j++) {
      const u = j / 6;
      const h = Math.min(1, Math.sqrt((1 - u) / 0.12));
      near.push(at(u, h));
      far.push(at(u, -h));
    }
    const pn = path(near);
    const pf = path(far);
    strokes.push({ path: pn, width: 1.2, press: 0.7 }, { path: pf, width: 1.2, press: 0.7 });
    shapes.push([...pn, ...path([...far].reverse())]);
    for (let j = 0; j < 3; j++) {
      const v = (j - 1) * 0.5;
      strokes.push({
        path: path([at(random.uniform(0.35, 0.5), v), at(0.95, v)]),
        width: 1.4,
        press: 0.55,
      });
    }
  }
  return { strokes, shapes };
}
