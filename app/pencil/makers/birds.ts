//
//  iamngoni.dev
//  birds.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The eight stone birds of Great Zimbabwe on their pillars, each a little different, as the real ones
 * are. Every bird stands for one app that runs in the browser.
 */
import { clamp, cloud, ease } from "../field";
import { BLUE, GREY } from "../leads";
import { Grid } from "../relief";
import { Sheet } from "../sheet";
import { meadow, spline } from "../stones";

interface Bird {
  /** How long its neck is, and how far the head hangs. */
  neck: number;
  nod: number;
  fat: number;
  tail: number;
  /** 1 looks left, -1 looks right. */
  turn: 1 | -1;
  /** How far it bends back. */
  lean: number;
  beak: number;
  tall: number;
  pillar: number;
  wide: number;
  mark: "circles" | "rings" | "chevron" | "plain";
}

const make = (
  neck: number,
  nod: number,
  fat: number,
  tail: number,
  turn: 1 | -1,
  lean: number,
  beak: number,
  tall: number,
  pillar: number,
  wide: number,
  mark: Bird["mark"],
): Bird => ({ neck, nod, fat, tail, turn, lean, beak, tall, pillar, wide, mark });

export const BIRDS: readonly Bird[] = [
  make(1, 0, 1, 1, 1, 0, 1, 1, 176, 1, "circles"),
  make(0.84, 9, 1.1, 0.82, 1, 3, 0.9, 0.95, 206, 0.92, "rings"),
  make(1.12, -6, 0.92, 0.9, 1, -2, 1.15, 1.02, 160, 1.05, "chevron"),
  make(0.92, 3, 1.05, 1.16, 1, 5, 1, 0.96, 192, 0.95, "plain"),
  make(1.06, 4, 0.96, 0.94, -1, 1, 1.1, 1, 184, 1, "plain"),
  make(0.8, 12, 1.14, 0.78, -1, 4, 0.85, 0.94, 168, 1.08, "plain"),
  make(1.1, -4, 0.94, 1.08, -1, -1, 1.05, 1.02, 200, 0.92, "chevron"),
  make(0.96, 0, 1.02, 1, -1, 2, 1, 0.98, 178, 1.02, "rings"),
];

/** The height of a bird that is as tall as the first one. */
export const BIRD = 140;

type Point = readonly [number, number];

/** The bird from the side, looking left. Its feet are at 0 and its crown is at 1. */
const BODY: readonly Point[] = [
  [-0.268, 0.792],
  [-0.268, 0.862],
  [-0.244, 0.922],
  [-0.196, 0.97],
  [-0.125, 0.998],
  [-0.045, 0.994],
  [0.028, 0.955],
  [0.06, 0.87],
  [0.064, 0.73],
  [0.072, 0.57],
  [0.095, 0.462],
  [0.17, 0.385],
  [0.284, 0.292],
  [0.395, 0.19],
  [0.478, 0.078],
  [0.492, 0.02],
  [0.43, 0],
  [0.33, 0.012],
  [0.2, 0.03],
  [0.09, 0.02],
  [-0.06, 0],
  [-0.17, 0.01],
  [-0.245, 0.06],
  [-0.288, 0.15],
  [-0.294, 0.27],
  [-0.252, 0.372],
  [-0.196, 0.44],
  [-0.172, 0.56],
  [-0.156, 0.69],
  [-0.15, 0.762],
  [-0.176, 0.806],
  [-0.222, 0.822],
];
/** Its beak, tail and throat are pointed. */
const SHARP = [0, 15, 30];
const WING: readonly Point[] = [
  [0.06, 0.455],
  [-0.07, 0.345],
  [-0.12, 0.235],
  [-0.05, 0.135],
  [0.11, 0.085],
  [0.29, 0.06],
  [0.48, 0.025],
];

/** A soft curve through some points. */
function soften(points: readonly Point[], n: number): Point[] {
  const d = [0];
  for (let i = 1; i < points.length; i++) {
    d.push(d[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  const x = spline(d, points.map((p) => p[0]));
  const y = spline(d, points.map((p) => p[1]));
  const long = d[d.length - 1];
  return Array.from({ length: n }, (_, i): Point => {
    const t = (long * i) / (n - 1);
    return [x(t), y(t)];
  });
}

const PARTS = SHARP.map((from, i) => {
  const to = SHARP[i + 1] ?? SHARP[0] + BODY.length;
  const points: Point[] = [];
  for (let k = from; k <= to; k++) points.push(BODY[k % BODY.length]);
  return soften(points, 8 * (points.length - 1) + 2);
});

/** What makes this bird different from the others. */
function bend(bird: Bird, [x0, y0]: Point): Point {
  let x = x0;
  let y = y0;
  if (x > 0.09 && y < 0.47) x = 0.09 + (x - 0.09) * bird.tail;
  if (y < 0.47) x *= bird.fat;
  if (y > 0.42) y = 0.42 + (y - 0.42) * bird.neck;
  const nod = (bird.nod * Math.PI * ease(0.6, 0.82, y0)) / 180;
  const cx = -0.05;
  const cy = 0.42 + 0.36 * bird.neck;
  let dx = x - cx;
  const dy = y - cy;
  if (y0 > 0.78 && x0 < -0.15) dx *= bird.beak;
  x = cx + dx * Math.cos(nod) - dy * Math.sin(nod);
  y = cy + dx * Math.sin(nod) + dy * Math.cos(nod);
  const lean = (bird.lean * Math.PI) / 180;
  return [
    (x * Math.cos(lean) + y * Math.sin(lean)) * bird.turn,
    y * Math.cos(lean) - x * Math.sin(lean) * 0.5,
  ];
}

interface Figure {
  bird: Bird;
  scale: number;
  /** The top of its pillar, when the ground is at 0. */
  top: number;
  put: (point: Point) => [number, number];
}

function figureOf(index: number): Figure {
  const bird = BIRDS[index];
  const scale = BIRD * bird.tall;
  const top = -bird.pillar;
  return { bird, scale, top, put: ([x, y]) => [x * scale, top - 3.5 - y * scale] };
}

/** How high a bird reaches above the ground it stands on, with its pillar. */
export const birdHeight = (index: number) => {
  const { bird, scale } = figureOf(index);
  return bird.pillar + 3.5 + scale * (0.42 + 0.58 * bird.neck);
};

/** One bird on its pillar. The middle of the pillar is at 0, and so is the ground. */
export function drawBird(sheet: Sheet, index: number): void {
  const { bird, scale, top } = figureOf(index);
  const random = sheet.random;
  const w = BIRD * 0.245 * bird.wide;
  sheet.guide(0, top - scale * (bird.neck * 0.58 + 0.42) - 26, 0, 10, { press: 0.34, at: 0, lasts: 0.1 });

  // The pillar
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  let offLeft = 0;
  let offRight = 0;
  for (let i = 0; i < 14; i++) {
    const k = i / 13;
    offLeft = offLeft * 0.6 + random.normal(0, 0.7);
    offRight = offRight * 0.6 + random.normal(0, 0.7);
    left.push([-w * (1 + 0.1 * k) - offLeft, top + k * bird.pillar]);
    right.push([w * (1 + 0.08 * k) + offRight, top + k * bird.pillar + 1]);
  }
  const rimLeft = [left[0][0] + 1, left[0][1] - 5];
  const rimRight = [right[0][0] - 1, right[0][1] - 6];
  for (const [side, press] of [
    [left, 0.86],
    [right, 0.52],
  ] as const) {
    sheet.line(side.flat(), {
      width: 1.5,
      press,
      over: 2,
      rise: 0.05,
      fall: 0.12,
      least: 0.5,
      at: 0.06,
      lasts: 0.1,
    });
    if (random.next() < 0.7) {
      const ox = random.normal(0, 0.8);
      const oy = random.normal(0, 0.8);
      sheet.line(
        side.flatMap(([x, y]) => [x + ox, y + oy]),
        { width: 1.1, press: press * 0.5, wobble: 0.8, at: 0.1, lasts: 0.08 },
      );
    }
  }
  sheet.line([left[0][0] - 1, left[0][1], ...rimLeft, ...rimRight, right[0][0] + 1, right[0][1]], {
    width: 1.5,
    press: 0.7,
    wobble: 0.4,
    over: 1.5,
    at: 0.05,
    lasts: 0.03,
  });
  sheet.line([...left[0], ...right[0]], { width: 1.2, press: 0.5, at: 0.06, lasts: 0.03 });

  const parts = PARTS.map((part) => part.map((p) => figurePoint(index, p)));
  const wing = soften(WING, 40).map((p) => figurePoint(index, p));
  const tone = toneOf(index, left, right, [rimLeft, rimRight], parts, wing, w);

  // The bird
  for (const part of parts) {
    let way = 0;
    for (let i = 1; i < part.length; i++) {
      way += Math.hypot(part[i][0] - part[i - 1][0], part[i][1] - part[i - 1][1]);
    }
    const pulls = Math.max(1, Math.floor(way / 62));
    for (let i = 0; i < pulls; i++) {
      const c0 = Math.floor((i * (part.length - 1)) / pulls);
      const c1 = Math.floor(((i + 1) * (part.length - 1)) / pulls);
      sheet.line(part.slice(Math.max(0, c0 - 1), c1 + 2).flat(), {
        width: 1.65,
        press: 0.84 * random.uniform(0.85, 1.08),
        wobble: 0.45,
        rise: 0.07,
        fall: 0.16,
        least: 0.45,
        step: 3,
        at: 0.18 + 0.16 * random.next(),
        lasts: 0.05,
      });
      if (random.next() < 0.5) {
        const ox = random.normal(0, 0.8);
        const oy = random.normal(0, 0.8);
        sheet.line(
          part.slice(c0, c1 + 1).flatMap(([x, y]) => [x + ox, y + oy]),
          { width: 1.1, press: 0.36, wobble: 0.8, step: 3, at: 0.3, lasts: 0.05 },
        );
      }
    }
  }
  details(sheet, index, wing);
  carvings(sheet, bird, top, w);

  const soft = tone.blur(1).field;
  for (const [angle, above, span, most, gap, start] of [
    [-54, 0.12, 0.62, 0.46, 3.5, 0.52],
    [-36, 0.38, 0.5, 0.46, 3.7, 0.66],
    [-70, 0.62, 0.36, 0.52, 3.6, 0.78],
  ]) {
    sheet.shade(soft, {
      angle,
      above,
      span,
      most,
      gap,
      width: 1.8,
      box: [-scale * 0.62, top - scale * 1.3, scale * 0.62, 4],
      reach: [12, 40],
      when: (_x, y) => start + (0.1 * (y - top + scale)) / (scale + bird.pillar),
      lasts: 0.006,
      bow: 0.9,
    });
  }
  for (let i = 0; i < 16; i++) {
    const x = random.uniform(-0.8, 0.8) * w;
    const y = random.uniform(top + 6, -6);
    sheet.line([x, y, x + random.uniform(1, 4), y + random.normal(0, 0.6)], {
      width: 0.95,
      press: 0.34,
      wobble: 0.1,
      step: 2,
      at: 0.88,
      lasts: 0.004,
    });
  }
  for (let i = 0; i < 5; i++) {
    // Its shadow on the ground
    const y = 1 + i * 1.9;
    sheet.line([-w * random.uniform(1.4, 2.4), y, w * random.uniform(0.4, 0.9), y + random.normal(0, 0.5)], {
      width: 1.8,
      press: 0.62 - 0.1 * i,
      at: 0.86,
      lasts: 0.02,
    });
  }
  meadow(sheet, -w * 1.3, w * 1.3, 5, 3, { tall: [5, 15], press: 0.5, when: 0.92 });
}

function figurePoint(index: number, point: Point): [number, number] {
  const { bird, put } = figureOf(index);
  return put(bend(bird, point));
}

function toneOf(
  index: number,
  left: readonly Point[],
  right: readonly Point[],
  rim: readonly (readonly number[])[],
  parts: readonly (readonly Point[])[],
  wing: readonly Point[],
  w: number,
): Grid {
  const { bird, scale, top } = figureOf(index);
  const area = [-scale * 0.64, top - scale * 1.32, scale * 0.64, 6] as const;
  const column = [...left, ...[...right].reverse(), rim[1], rim[0]].flat() as number[];
  const pillar = Grid.over(area).fill(column).round(w * 0.92, 0.02);
  const inside = Grid.over(area).fill(parts.flat(2));
  const body = Grid.over(area).fill(parts.flat(2)).round(scale * 0.15, 0.03);
  const under = Grid.over(area).fill([
    ...wing.flat(),
    ...[...wing].reverse().flatMap(([x, y]) => [x, y + scale * 0.05]),
  ]);
  const stain = cloud(index + 60, [6, 2]);
  return pillar.map((value, x, y, k) => {
    if (inside.values[k] > 0.5) return clamp(body.values[k] + (under.values[k] > 0.5 ? 0.34 : 0));
    if (value <= 0 && (y < top - 4 || Math.abs(x) > w)) return 0;
    return clamp(value + (stain(x, y) > 0.8 ? 0.16 : 0) + 0.24 * ease(top + 26, top + 2, y));
  });
}

/** The edge of the wing, the eye, the mouth and the toes. */
function details(sheet: Sheet, index: number, wing: readonly Point[]): void {
  const { bird, scale, put } = figureOf(index);
  sheet.line(wing.flat(), {
    width: 1.4,
    press: 0.78,
    wobble: 0.4,
    fall: 0.2,
    least: 0.4,
    step: 3,
    at: 0.34,
    lasts: 0.05,
  });
  const end = wing[wing.length - 1];
  for (const f of [0.18, 0.34, 0.5]) {
    const a = wing[Math.floor(8 + f * 28)];
    const ex = a[0] + (end[0] - a[0]) * 0.78;
    const ey = a[1] + (end[1] - a[1]) * 0.78 - scale * 0.012;
    sheet.line([a[0], a[1] - scale * (0.055 + 0.05 * f), ex, ey - scale * 0.05 * (1 - f)], {
      width: 1.05,
      press: 0.42,
      bow: -1.5 * bird.turn,
      fall: 0.4,
      at: 0.4,
      lasts: 0.03,
    });
  }
  const [eyeX, eyeY] = figurePoint(index, [-0.055, 0.868]);
  const eye: number[] = [];
  for (let i = 0; i < 16; i++) {
    const t = (6.6 * i) / 15;
    eye.push(eyeX + Math.cos(t) * scale * 0.024, eyeY + Math.sin(t) * scale * 0.024);
  }
  sheet.line(eye, { width: 1.25, press: 0.8, wobble: 0.2, step: 2, at: 0.36, lasts: 0.02 });
  sheet.line([eyeX - 0.6, eyeY, eyeX + 0.8, eyeY + 0.4], {
    width: 2.4,
    press: 0.9,
    wobble: 0,
    step: 1,
    at: 0.38,
    lasts: 0.01,
  });
  const mouth: readonly Point[] = [
    [-0.258, 0.838],
    [-0.215, 0.866],
    [-0.16, 0.866],
    [-0.112, 0.842],
  ];
  sheet.line(
    mouth.flatMap((p) => figurePoint(index, p)),
    { width: 1.2, press: 0.74, wobble: 0.2, step: 2.5, at: 0.37, lasts: 0.02 },
  );
  for (const f of [-0.15, -0.075, 0]) {
    const x = f * bird.fat * bird.turn;
    sheet.line([...put([x - 0.006, 0.03]), ...put([x, -0.022])], {
      width: 1.4,
      press: 0.72,
      wobble: 0.2,
      step: 2.5,
      at: 0.4,
      lasts: 0.02,
    });
  }
}

/** What is carved into the pillar. */
function carvings(sheet: Sheet, bird: Bird, top: number, w: number): void {
  if (bird.mark === "plain") return;
  const carve = (path: number[], press = 0.56, width = 1.15) =>
    sheet.line(path, {
      width,
      press,
      wobble: 0.35,
      rise: 0.08,
      fall: 0.2,
      least: 0.4,
      step: 3,
      at: 0.46,
      lasts: 0.03,
    });
  const levels = { chevron: [22, 46], rings: [20, 27, 58, 65], circles: [48, 54] }[bird.mark];
  for (const level of levels) {
    const path: number[] = [];
    for (let i = 0; i < 9; i++) {
      const u = -1 + i / 4;
      path.push(u * w * 0.98, top + level + 2.6 * (1 - u * u));
    }
    carve(path);
  }
  if (bird.mark === "chevron") {
    let last: number[] | null = null;
    for (let i = 0; i <= 10; i++) {
      const u = -0.94 + (1.88 * i) / 10;
      const point = [u * w, top + 24.5 + 2.4 * (1 - u * u) + (i % 2 ? 2 : 19)];
      if (last) carve([...last, ...point], 0.74, 1.3);
      last = point;
    }
  }
  if (bird.mark === "circles") {
    for (const f of [-0.46, 0.46]) {
      for (const radius of [7.5, 3.4]) {
        const path: number[] = [];
        for (let i = 0; i < 18; i++) {
          const t = (6.6 * i) / 17;
          path.push(f * w + Math.cos(t) * radius * 0.92, top + 30 + Math.sin(t) * radius);
        }
        carve(path, 0.64);
      }
    }
  }
}

/** Only the bird, standing on something else at 0. */
export function perchedBird(index: number, seed: number): Sheet {
  const sheet = new Sheet(seed);
  drawBird(sheet, index);
  const top = -BIRDS[index].pillar - 3;
  const bird = new Sheet(1);
  sheet.sift((_x, _y, lead, i) => {
    if (lead !== GREY) return false;
    const points = sheet.stroke(i);
    for (let k = 1; k < points.length; k += 4) if (points[k] > top + 1.5) return false;
    return true;
  });
  return bird.join(sheet, { y: -top });
}

/** A pillar whose bird has flown: blue dashes say where it stood. */
export function emptyPillar(index: number, seed: number): Sheet {
  const sheet = new Sheet(seed);
  drawBird(sheet, index);
  const top = -BIRDS[index].pillar - 3;
  sheet.sift((_x, _y, lead, i) => {
    if (lead !== GREY) return true;
    const points = sheet.stroke(i);
    for (let k = 1; k < points.length; k += 4) if (points[k] > top + 1.5) return true;
    return false;
  });
  for (const part of PARTS) {
    const points = part.map((p) => figurePoint(index, p));
    let on = true;
    let way = 0;
    let dash: number[] = [...points[0]];
    for (let i = 1; i < points.length; i++) {
      way += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
      if (on) dash.push(...points[i]);
      if (way < (on ? 8 : 5)) continue;
      if (on) {
        sheet.line(dash, {
          width: 1.35,
          press: 0.72,
          lead: BLUE,
          wobble: 0.15,
          rise: 0.05,
          fall: 0.1,
          least: 0.6,
          step: 2,
          at: 0.9,
          lasts: 0.02,
        });
      }
      on = !on;
      way = 0;
      dash = [...points[i]];
    }
  }
  return sheet;
}

/** A single feather on its way down. */
export function drawFeather(sheet: Sheet, x: number, y: number, long: number, turn: number): void {
  const random = sheet.random;
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const put = (u: number, v: number) => [x + u * c - v * s, y + u * s + v * c];
  const bow = (u: number) => (7 * Math.sin(u * Math.PI) * long) / 90;
  const shaft: number[] = [];
  for (let i = 0; i < 24; i++) shaft.push(...put((i / 23) * long, bow(i / 23)));
  sheet.line(shaft, { width: 1.5, press: 0.9, wobble: 0.2, step: 3, at: 0, lasts: 0.3 });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 46; i++) {
      if (random.next() < 0.05) continue;
      const u = 0.2 + (0.785 * i) / 45;
      const w =
        long *
        0.135 *
        Math.sin((Math.min(1, (u - 0.14) / 0.5) * Math.PI) / 2) *
        (1 - (Math.max(0, u - 0.72) / 0.28) * 0.75);
      const ax = u * long;
      const ay = bow(u);
      const bx = ax + w * 0.85;
      const by = ay + side * w;
      sheet.line(
        [...put(ax, ay), ...put((ax + bx) / 2 - w * 0.05, (ay + by) / 2 + side * w * 0.1), ...put(bx, by)],
        {
          width: 1.05,
          press: random.uniform(0.42, 0.7) * (side > 0 ? 1.15 : 0.85),
          wobble: 0.15,
          rise: 0.05,
          fall: 0.35,
          step: 2.5,
          at: 0.2 + 0.6 * u,
          lasts: 0.04,
        },
      );
    }
  }
}
