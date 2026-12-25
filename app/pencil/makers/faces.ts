//
//  iamngoni.dev
//  faces.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The sides of the enclosure's walls, stone by stone. They are drawn as if each side was rolled out flat:
 * x goes along it, y up. rising.ts bends them round and stands them up.
 */
import { monthAngle, RINGS, type PlanShape, type Wall } from "../enclosure";
import { clamp } from "../field";
import type { Sheet } from "../sheet";

/**
 * Every side has a strip of this width for itself: the outer and the inner side of each ring, and after them
 * the two ends of each wall.
 */
export const STRIP = 10_000;
export const ENDS = 2 * RINGS.length;
/** How many courses of stones a wall is high. */
export const COURSES = 11;
const RAD = Math.PI / 180;

/** How long one degree of a side is. */
export const degreeOf = (size: number, out: number) => size * out * RAD;

export function drawFaces(sheet: Sheet, plan: PlanShape, walls: readonly Wall[], high: number): void {
  const random = sheet.random;
  const course = high / COURSES;
  walls.forEach(({ from, to, ring }, wall) => {
    const [face, thick] = RINGS[ring];
    for (const end of [0, 1]) drawEnd(sheet, STRIP * (ENDS + 2 * wall + end), thick * plan.size, high);
    for (const [side, out] of [face, face - thick].entries()) {
      const degree = degreeOf(plan.size, out);
      const x0 = STRIP * (2 * ring + side);
      const a0 = (monthAngle(plan, from) + 0.5) * degree;
      const a1 = (monthAngle(plan, to) - 0.5) * degree;
      // Light comes from the upper right of the plan
      const dark = (x: number) => {
        const a = (x / degree) * RAD;
        const facing = (Math.sin(a) * -0.62 - Math.cos(a) * -0.78) * (side ? -1 : 1);
        return clamp(0.5 + 0.62 * facing);
      };
      for (let x = a0; x < a1; x += 60) {
        // Its foot on the ground
        const end = Math.min(a1, x + 62);
        sheet.line([x0 + x, 0.6, x0 + (x + end) / 2, 0.6, x0 + end, 0.6], { width: 1.3, press: 0.56, wobble: 0.5, step: 9 });
      }
      for (let row = 0; row < COURSES; row++) {
        const y0 = row * course;
        const y1 = y0 + course;
        for (let x = a0; x < a1 - 2; ) {
          const end = Math.min(a1, x + random.uniform(34, 90));
          const n = Math.max(2, Math.ceil((end - x) / 9));
          const path: number[] = [];
          for (let i = 0; i <= n; i++) path.push(x0 + x + ((end - x) * i) / n, y1);
          sheet.line(path, {
            width: row === COURSES - 1 ? 1.4 : 1,
            press: (row === COURSES - 1 ? 0.7 : 0.4) * random.uniform(0.7, 1.15),
            wobble: 0.35,
            rise: 0.1,
            fall: 0.1,
            step: 9,
          });
          x = end + random.uniform(0, 3);
        }
        for (let x = a0 + random.uniform(2, 12); x < a1 - 2; x += random.uniform(9, 21)) {
          sheet.line([x0 + x, y0 + 0.6, x0 + x + random.normal(0, 0.4), y1 - 0.6], {
            width: 1,
            press: 0.42 * random.uniform(0.6, 1.2),
            wobble: 0.1,
            step: 5,
          });
        }
      }
      for (let x = a0; x < a1; x += random.uniform(2.4, 4.4)) {
        // Shade in long slanting strokes, from the foot of the wall up
        const depth = dark(x);
        if (depth < 0.3 || random.next() > 0.35 + depth) continue;
        const begins = random.uniform(0, 0.55) * high;
        const ends = Math.min(high, begins + random.uniform(0.25, 0.6) * high * (0.5 + depth));
        const lean = (ends - begins) * 0.34;
        sheet.line([x0 + x, begins, x0 + Math.min(a1, x + lean / 2), (begins + ends) / 2, x0 + Math.min(a1, x + lean), ends], {
          width: 1.4,
          press: (0.2 + 0.42 * depth) * random.uniform(0.7, 1.1),
          wobble: 0.4,
          rise: 0.2,
          fall: 0.35,
          step: 8,
        });
      }
    }
  });
}

/** The narrow end of a wall, where one goes in: its two corners and the stones between them. */
function drawEnd(sheet: Sheet, x0: number, wide: number, high: number): void {
  const random = sheet.random;
  const course = high / COURSES;
  for (const x of [0.4, wide - 0.4]) {
    const path: number[] = [];
    for (let row = 0; row <= COURSES; row++) path.push(x0 + x, row * course);
    sheet.line(path, { width: 1.3, press: 0.6, wobble: 0.3, step: course });
  }
  for (let row = 0; row < COURSES; row++) {
    const y = row * course;
    sheet.line([x0, y + 0.5, x0 + wide, y + 0.5], { width: 1, press: 0.42 * random.uniform(0.7, 1.15), wobble: 0.3, step: 6 });
    const x = wide * random.uniform(0.25, 0.75);
    sheet.line([x0 + x, y + 0.6, x0 + x, y + course - 0.6], { width: 1, press: 0.4, wobble: 0.1, step: 5 });
  }
}
