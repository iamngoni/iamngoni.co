//
//  iamngoni.dev
//  plan.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The jobs as the ground plan of the Great Enclosure. Time runs round it from the tower and back to
 * the tower: a month is always the same angle. Jobs that ran at the same time stand next to each
 * other, so the two that go on today make the narrow passage that leads to the tower.
 */
import { clamp } from "../field";
import type { Box } from "../shape";
import { BLUE, GREY, type Sheet } from "../sheet";

export interface Wall {
  /** The first month, and the month after the last, counted from the plan's first. */
  from: number;
  to: number;
  /** 0 is the outer ring, 2 the inner one. */
  ring: number;
}

export interface PlanShape {
  x: number;
  y: number;
  /** The distance from the middle to the outer face. */
  size: number;
  /** How many months go round it. */
  months: number;
}

/** Where the tower stands (degrees from north, clockwise), and how far round the time goes. */
const START = 150;
const TURN = 334;
/** The outer face and the thickness of the three rings. */
export const RINGS = [
  [1, 0.066],
  [0.862, 0.058],
  [0.735, 0.052],
] as const;
const RAD = Math.PI / 180;

/** The real enclosure is no circle either: it is longer from north-west to south-east. */
const radiusAt = (degrees: number) => {
  const a = degrees * RAD;
  return 1 + 0.07 * Math.cos(2 * (a - 142 * RAD)) + 0.01 * Math.cos(3 * a + 0.6) + 0.006 * Math.cos(5 * a);
};

/** A point of the plan. `out` is the distance from its middle, 1 on the outer face. */
export function planPoint({ x, y, size }: PlanShape, degrees: number, out: number): [number, number] {
  const a = degrees * RAD;
  const r = size * (radiusAt(degrees) - 1 + out);
  return [x + r * Math.sin(a), y - r * Math.cos(a)];
}

/** The angle at which a month begins. */
export const monthAngle = (plan: PlanShape, month: number) => START + 7 + (month * TURN) / plan.months;

/** The tower stands for today. */
export function planTower(plan: PlanShape): { x: number; y: number; radius: number } {
  const [x, y] = planPoint(plan, START - 2, 0.905);
  return { x, y, radius: plan.size * 0.074 };
}

/** Which wall lies under a point, or -1. A little more than the wall itself counts. */
export function wallAt(plan: PlanShape, walls: readonly Wall[], px: number, py: number): number {
  const dx = px - plan.x;
  const dy = py - plan.y;
  let degrees = Math.atan2(dx, -dy) / RAD;
  while (degrees < START) degrees += 360;
  const out = Math.hypot(dx, dy) / plan.size + 1 - radiusAt(degrees);
  let best = -1;
  let near = 0.03;
  walls.forEach(({ from, to, ring }, i) => {
    if (degrees < monthAngle(plan, from) - 1 || degrees > monthAngle(plan, to) + 1) return;
    const [face, thick] = RINGS[ring];
    const off = Math.max(out - face, face - thick - out, 0);
    if (off < near) {
      near = off;
      best = i;
    }
  });
  return best;
}

/** The parts of a line that stay clear of the words: a draughtsman breaks a guide line where something is written. */
function clearOf(path: readonly number[], words: readonly Box[], side = 8, above = 3): number[][] {
  const out: number[][] = [];
  let part: number[] = [];
  for (let i = 0; i < path.length; i += 2) {
    const x = path[i];
    const y = path[i + 1];
    const free = !words.some(
      ([x0, y0, x1, y1]) => x > x0 - side && x < x1 + side && y > y0 - above && y < y1 + above,
    );
    if (free) {
      part.push(x, y);
    } else if (part.length) {
      out.push(part);
      part = [];
    }
  }
  if (part.length) out.push(part);
  return out.filter((p) => p.length > 6);
}

export interface PlanStyle {
  /** Months since the plan's first at which a year begins. */
  years: readonly number[];
  words?: readonly Box[];
  /** How long the stones are, more for a small plan. */
  stone?: number;
}

/** The whole plan in graphite. The walls that are still being built are the darker ones. */
export function drawPlan(sheet: Sheet, plan: PlanShape, walls: readonly Wall[], style: PlanStyle): void {
  const { years, words = [], stone = 1 } = style;
  for (const [out, press] of [
    [1, 0.5],
    [0.862, 0.4],
    [0.735, 0.34],
  ]) {
    const path: number[] = [];
    for (let i = 0; i < 480; i++) path.push(...planPoint(plan, START - 20 + (372 * i) / 479, out - 0.03));
    let done = 0;
    for (const part of clearOf(path, words)) {
      sheet.line(part, {
        width: 1.4,
        press,
        lead: BLUE,
        wobble: 1,
        rise: 0.03,
        fall: 0.06,
        least: 0.4,
        at: (0.14 * done) / path.length,
        lasts: (0.14 * part.length) / path.length,
      });
      done += part.length;
    }
  }
  for (const month of years) {
    const a = monthAngle(plan, month);
    const path: number[] = [];
    for (let i = 0; i < 40; i++) path.push(...planPoint(plan, a, 1.075 - (0.18 * i) / 39));
    const tick = clearOf(path, words, 5)[0];
    if (!tick) continue;
    const n = tick.length;
    sheet.guide(tick[0], tick[1], tick[n - 2], tick[n - 1], {
      over: n === path.length ? 3 : 0,
      at: 0.08,
      lasts: 0.05,
    });
  }
  for (const wall of walls) drawWall(sheet, plan, wall, { stone });
  drawToday(sheet, plan);
}

/** One wall of the plan, seen from above. With `lead` blue it is the one that is pointed at. */
export function drawWall(
  sheet: Sheet,
  plan: PlanShape,
  { from, to, ring }: Wall,
  style: { stone?: number; lead?: typeof GREY | typeof BLUE } = {},
): void {
  const { stone = 1, lead = GREY } = style;
  const random = sheet.random;
  const first = sheet.length;
  const [face, thick] = RINGS[ring];
  const a0 = monthAngle(plan, from) + 0.5;
  const a1 = monthAngle(plan, to) - 0.5;
  const today = to >= plan.months || lead === BLUE;
  const begins = lead === BLUE ? 0 : 0.14 + (0.7 * from) / plan.months;
  const lasts = lead === BLUE ? 0.8 : (0.72 * (to - from)) / plan.months;
  const when = (a: number) => begins + (lasts * (a - a0)) / (a1 - a0);
  const at = (a: number, out: number) => planPoint(plan, a, out);

  for (const [out, press] of [
    [face, 0.84],
    [face - thick, 0.72],
  ]) {
    // Its two faces, drawn in a few pulls
    const n = Math.max(6, Math.floor(a1 - a0));
    const path: [number, number][] = [];
    for (let i = 0; i < n; i++) path.push(at(a0 + ((a1 - a0) * i) / (n - 1), out));
    const pulls = Math.max(1, Math.floor(n / 28));
    for (let i = 0; i < pulls; i++) {
      const c0 = Math.floor((i * (n - 1)) / pulls);
      const c1 = Math.floor(((i + 1) * (n - 1)) / pulls);
      sheet.line(path.slice(Math.max(0, c0 - 1), c1 + 2).flat(), {
        width: today ? 1.7 : 1.45,
        press: press * random.uniform(0.88, 1.08),
        wobble: 0.7,
        rise: 0.08,
        fall: 0.15,
        least: 0.45,
        step: 4,
        at: begins + (lasts * i) / pulls,
        lasts: lasts / pulls,
      });
    }
  }
  for (const [a, side] of [
    [a0, -1],
    [a1, 1],
  ]) {
    // Rounded ends, as at the entrances
    const path: number[] = [];
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      path.push(...at(a + side * Math.sin(t * Math.PI) * thick * 26, face - thick * t));
    }
    sheet.line(path, { width: 1.5, press: 0.8, wobble: 0.3, step: 3, at: when(a), lasts: 0.006 });
  }

  const rows = 3;
  for (let row = 0; row < rows; row++) {
    // The stones of its top
    const outer = face - (thick * (row + 0.02)) / rows;
    const inner = face - (thick * (row + 0.98)) / rows;
    for (let a = a0 + random.uniform(0, 1.6); a < a1 - 0.4; ) {
      const b = Math.min(a1, a + random.uniform(1.5, 2.9) * stone);
      const time = when((a + b) / 2) + 0.012;
      sheet.line([...at(b, outer - 0.004), ...at(b + random.normal(0, 0.12), inner + 0.003)], {
        width: 1.05,
        press: 0.46 * random.uniform(0.6, 1.2),
        wobble: 0.15,
        step: 2.5,
        at: time,
        lasts: 0.002,
      });
      if (row < rows - 1 && random.next() < 0.86) {
        const path: number[] = [];
        for (let i = 0; i < 4; i++) path.push(...at(a + 0.15 + ((b - a - 0.3) * i) / 3, inner));
        sheet.line(path, {
          width: 1,
          press: 0.36 * random.uniform(0.6, 1.2),
          wobble: 0.2,
          step: 3,
          at: time,
          lasts: 0.002,
        });
      }
      if (random.next() < (today ? 0.62 : 0.16)) {
        const n = Math.floor(((b - a) * plan.size * 0.0175 * face) / 2.6) + 1;
        for (let i = 0; i < n; i++) {
          const x = a + ((b - a) * (i + 0.5)) / n;
          sheet.line([...at(x + 0.22, outer - 0.005), ...at(x - 0.22, inner + 0.005)], {
            width: 1.35,
            press: (today ? 0.5 : 0.3) * random.uniform(0.75, 1.1),
            wobble: 0.1,
            step: 2.5,
            at: time + 0.004,
            lasts: 0.001,
          });
        }
      }
      a = b;
    }
  }
  for (let a = a0 + 1; a < a1 - 1; a += 1.15) {
    // Shade on the ground, on the side away from the light
    const b = a + random.uniform(-0.3, 0.3);
    const [ox, oy] = at(b, 1);
    const [px, py] = at(b, 1.02);
    const d = Math.hypot(px - ox, py - oy) || 1;
    const nx = (px - ox) / d;
    const ny = (py - oy) / d;
    const facing = nx * -0.62 + ny * 0.78;
    const long = Math.abs(facing) * random.uniform(7, 13);
    if (long <= 3) continue;
    const side = facing > 0 ? 1 : -1;
    const [qx, qy] = at(b, facing > 0 ? face : face - thick);
    const gx = qx + nx * side * 1.5 + 2.5;
    const gy = qy + ny * side * 1.5 - 2.5;
    sheet.line([gx, gy, gx - long * 0.62, gy + long * 0.78], {
      width: 1.7,
      press: 0.46 * Math.sqrt(Math.abs(facing)) * random.uniform(0.7, 1.1),
      wobble: 0.2,
      rise: 0.1,
      fall: 0.6,
      step: 3,
      at: when(b) + 0.02,
      lasts: 0.002,
    });
  }
  if (lead !== GREY) sheet.tint(first, lead);
}

function drawToday(sheet: Sheet, plan: PlanShape): void {
  const random = sheet.random;
  const { x, y, radius } = planTower(plan);
  for (const [share, press] of [
    [1, 0.9],
    [0.7, 0.5],
    [0.4, 0.42],
  ]) {
    const path: number[] = [];
    for (let i = 0; i < 60; i++) {
      const t = -0.4 + (7.183 * i) / 59;
      path.push(x + Math.cos(t) * radius * share, y + Math.sin(t) * radius * share);
    }
    sheet.line(path, {
      width: share === 1 ? 1.6 : 1.1,
      press,
      rise: 0.05,
      fall: 0.1,
      least: 0.5,
      step: 3,
      at: 0.9,
      lasts: 0.03,
    });
  }
  [
    [1, 0.7, 26],
    [0.7, 0.4, 17],
    [0.4, 0.08, 9],
  ].forEach(([outer, inner, n], ring) => {
    for (let i = 0; i < n; i++) {
      const b = (Math.PI * 2 * (i + 0.5 * ring + random.normal(0, 0.1))) / n;
      const dx = Math.cos(b) * radius;
      const dy = Math.sin(b) * radius;
      sheet.line([x + dx * outer * 0.97, y + dy * outer * 0.97, x + dx * inner * 1.05, y + dy * inner * 1.05], {
        width: 1,
        press: 0.5,
        wobble: 0.1,
        step: 2,
        at: 0.93,
        lasts: 0.002,
      });
    }
  });
  sheet.shade(
    (px, py) => {
      const dx = (px - x) / radius;
      const dy = (py - y) / radius;
      return Math.hypot(dx, dy) < 0.97 ? clamp(0.5 - 0.55 * (dx * 0.7 - dy * 0.7)) : 0;
    },
    {
      angle: -52,
      gap: 3.4,
      above: 0.18,
      span: 0.6,
      most: 0.6,
      width: 1.8,
      box: [x - radius, y - radius, x + radius, y + radius],
      reach: [12, 30],
      when: 0.945,
      lasts: 0.003,
      bow: 0.5,
    },
  );
  sheet.guide(x - radius * 1.9, y, x + radius * 1.9, y, { press: 0.5, at: 0.1, lasts: 0.03 });
  sheet.guide(x, y - radius * 1.9, x, y + radius * 1.9, { press: 0.5, at: 0.1, lasts: 0.03 });
}
