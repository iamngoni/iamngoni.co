//
//  iamngoni.dev
//  enclosure.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Where everything lies on the ground plan of the Great Enclosure. Time runs round it from the tower
 * and back to the tower: a month is always the same angle. The page asks here which wall the pointer
 * is on; makers/plan.ts draws it.
 */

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
export const START = 150;
export const TURN = 334;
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

/** Which wall lies under a point, or -1. As much as `reach` beside the wall itself counts. */
export function wallAt(plan: PlanShape, walls: readonly Wall[], px: number, py: number, reach = 0.03): number {
  const dx = px - plan.x;
  const dy = py - plan.y;
  let degrees = Math.atan2(dx, -dy) / RAD;
  while (degrees < START) degrees += 360;
  const out = Math.hypot(dx, dy) / plan.size + 1 - radiusAt(degrees);
  let best = -1;
  let near = reach;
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
