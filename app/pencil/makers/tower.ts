//
//  iamngoni.dev
//  tower.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * A post as a round tower: one course of stones for every fifty words, a band of zigzag wherever a
 * new part begins. The time of a stroke only depends on how high it is, so a tower can stop at any
 * course and go on later, as it does beside a post that is being read.
 */
import { clamp, cloud, ease } from "../field";
import { BLUE } from "../leads";
import { smallStones } from "../masonry";
import { radiusAt, RISE, risenAt, type TowerPlan } from "../measure";
import type { Box } from "../shape";
import { Sheet } from "../sheet";

const LONG = [11, 19] as const;

function helpers(plan: TowerPlan) {
  const { x, ground, high, base, courses } = plan;
  const one = high / courses;
  const radius = (z: number) => radiusAt(plan, z);
  const level = (z: number) => ground - z;
  /** A course looks a little bent, because we stand below it. */
  const bend = (u: number, z: number) => (3 * (1 - u * u) * radius(z)) / base;
  const zigzag = (c: number, reach = 0.97) => {
    const z = c * one;
    const r = radius(z + one / 2);
    const n = Math.max(5, Math.floor((r * 2) / 11));
    const points: [number, number, number][] = [];
    for (let i = 0; i <= 2 * n; i++) {
      const u = -reach + (2 * reach * i) / (2 * n);
      points.push([x + u * r, level(z + one * (i % 2 ? 1.75 : 0.12)) + bend(u, z), u]);
    }
    return points;
  };
  const curve = (c: number, up: number, n = 14) => {
    const z = c * one;
    const r = radius(z + one / 2);
    const path: number[] = [];
    for (let i = 0; i < n; i++) {
      const u = -1 + (2 * i) / (n - 1);
      path.push(x + u * r, level(z + one * up) + bend(u, z));
    }
    return path;
  };
  return { one, radius, level, bend, zigzag, curve };
}

/** The tower in graphite, from the ground up. */
export function drawTower(sheet: Sheet, plan: TowerPlan, ink = 1): void {
  const { x, ground, high, base, courses } = plan;
  const random = sheet.random;
  const { one, radius, level, bend, zigzag, curve } = helpers(plan);
  const marks = new Set(plan.marks.filter((c) => c < courses - 1));

  sheet.guide(x, ground - high - 26, x, ground + 14, { press: 0.5, at: 0, lasts: 0.06 });
  for (const side of [-1, 1]) {
    const path: number[] = [];
    for (let i = 0; i < 20; i++) {
      const z = -4 + ((high + 22) * i) / 19;
      path.push(x + side * radius(z), level(z));
    }
    sheet.line(path, {
      width: 1.35,
      press: 0.5,
      lead: BLUE,
      rise: 0.05,
      fall: 0.2,
      least: 0.4,
      at: 0.02,
      lasts: 0.06,
    });
  }
  for (const f of [0, 0.5, 1]) {
    const path: number[] = [];
    const r = radius(high * f);
    for (let i = 0; i < 20; i++) {
      const u = -1.12 + (2.24 * i) / 19;
      path.push(x + u * r, level(high * f) + 3.5 * (1 - u * u) * (r / base) * (0.4 + 0.6 * (1 - f)));
    }
    sheet.line(path, {
      width: 1.3,
      press: 0.44,
      lead: BLUE,
      wobble: 0.3,
      rise: 0.05,
      fall: 0.1,
      least: 0.4,
      at: 0.04,
      lasts: 0.05,
    });
  }
  // Its shadow on the ground
  for (let i = 0; i < 4; i++) {
    const y = ground + 2 + i * 1.9;
    sheet.line(
      [x - base * random.uniform(1.15, 1.7), y, x + base * random.uniform(0.5, 0.95), y + random.normal(0, 0.5)],
      { width: 1.7, press: ink * (0.56 - 0.1 * i), at: 0.09, lasts: 0.02 },
    );
  }

  const places: Box[] = [];
  const tones: number[] = [];
  const times: number[] = [];
  for (let c = 0; c < courses; c++) {
    const z = c * one;
    const time = risenAt(plan, z);
    if (marks.has(c)) {
      const points = zigzag(c);
      for (let i = 0; i + 1 < points.length; i++) {
        const [ax, ay, u] = points[i];
        const [bx, by] = points[i + 1];
        sheet.line([ax, ay, bx, by], {
          width: 1.35,
          press: ink * (0.88 - 0.15 * (u + 1)),
          wobble: 0.25,
          over: 0.8,
          step: 3,
          at: time,
          lasts: 0.004,
        });
      }
      for (const up of [0, 1.9]) {
        sheet.line(curve(c, up), {
          width: 1.15,
          press: ink * 0.62,
          wobble: 0.3,
          step: 4,
          at: time,
          lasts: 0.01,
        });
      }
      continue;
    }
    if (marks.has(c - 1)) continue;
    const r = radius(z + one / 2);
    for (let a = -Math.PI / 2 + random.uniform(-0.2, 0); a < Math.PI / 2; ) {
      const b = a + random.uniform(LONG[0], LONG[1]) / r;
      const from = Math.max(a, -Math.PI / 2);
      const to = Math.min(b, Math.PI / 2);
      a = b;
      if (to - from <= 0.05) continue;
      if (c >= courses - 2 && random.next() < 0.36 * (c - courses + 3)) continue; // its crown has crumbled
      const x0 = x + r * Math.sin(from);
      const x1 = x + r * Math.sin(to);
      const u = ((x0 + x1) / 2 - x) / r;
      const y = level(z) + bend(u, z);
      places.push([x0 + 0.3, y - one * random.uniform(0.94, 1.02), x1 - 0.3, y]);
      tones.push(
        clamp(0.44 - 0.52 * u + random.normal(0, 0.08) + (random.next() < 0.1 ? 0.2 : 0)),
      );
      times.push(time + 0.012 * random.next());
    }
  }
  smallStones(
    sheet,
    places,
    (i) => tones[i],
    (i) => times[i],
    { ink, width: 1, joint: 0.3, rough: 0.85, detail: 0.8, lasts: 0.004 },
  );

  const patch = cloud(Math.floor(x) % 97, [9, 4]);
  const tone = (px: number, py: number) => {
    const z = ground - py;
    if (z <= 0 || z >= high) return 0;
    const u = (px - x) / Math.max(radius(z), 1);
    if (Math.abs(u) >= 0.99) return 0;
    return clamp(0.36 - 0.6 * u + 0.26 * ease(0.72, 0.95, patch(px, py)));
  };
  for (const [angle, above, span, most, gap] of [
    [-56, 0.16, 0.62, 0.42, 3.7],
    [-40, 0.46, 0.46, 0.42, 3.9],
    [-68, 0.7, 0.34, 0.46, 3.9],
  ]) {
    sheet.shade(tone, {
      angle,
      above,
      span,
      gap,
      most: most * ink,
      width: 1.8,
      box: [x - base - 4, ground - high - 4, x + base + 4, ground + 4],
      reach: [14, 48],
      when: (_px, py) => risenAt(plan, ground - py) + 0.02,
      lasts: 0.004,
      bow: 0.9,
    });
  }
  for (const side of [-1, 1]) {
    const n = Math.max(3, Math.floor(high / 22));
    const path: number[] = [];
    for (let i = 0; i < n; i++) {
      const z = (high * i) / (n - 1);
      path.push(x + side * radius(z) + random.normal(0, 0.5), level(z));
    }
    for (let i = 0; i < n - 1; i += 3) {
      sheet.line(path.slice(2 * i, 2 * (i + 5)), {
        width: 1.4,
        press: ink * (side < 0 ? 0.78 : 0.42) * random.uniform(0.85, 1.1),
        wobble: 0.4,
        rise: 0.1,
        fall: 0.2,
        at: risenAt(plan, (high * i) / (n - 1)) + 0.01,
        lasts: (RISE[1] * 4) / (n - 1),
      });
    }
  }
}

/**
 * The courses that are still missing, in light blue: the next three, and every band of zigzag. Each is
 * drawn by itself, so it stays as it is when the ones below it are laid.
 */
export function drawRest(sheet: Sheet, plan: TowerPlan, laid: number): void {
  const marks = new Set(plan.marks.filter((c) => c < plan.courses - 1));
  for (let c = laid; c < plan.courses; c++) {
    const own = new Sheet(7 * c + 3);
    drawMissing(own, plan, c, c - laid, marks.has(c));
    sheet.join(own);
  }
}

function drawMissing(sheet: Sheet, plan: TowerPlan, c: number, above: number, band: boolean): void {
  const { x, courses } = plan;
  const { one, radius, level, bend, zigzag, curve } = helpers(plan);
  const random = sheet.random;
  const near = above < 3;
  if (near || band || c === courses - 1) {
    sheet.line(curve(c, 1, 16), {
      width: 1.15,
      press: Math.max(0.2, 0.62 - 0.05 * above),
      lead: BLUE,
      wobble: 0.3,
      rise: 0.06,
      fall: 0.1,
      step: 4,
      lasts: 0.3,
    });
  }
  if (band) {
    sheet.line(
      zigzag(c).flatMap(([px, py]) => [px, py]),
      {
        width: 1.2,
        press: 0.55,
        lead: BLUE,
        wobble: 0.15,
        rise: 0.02,
        fall: 0.04,
        step: 2.5,
        lasts: 0.6,
      },
    );
  }
  if (!near) return;
  const z = c * one;
  const r = radius(z + one / 2);
  const next = () => random.uniform(LONG[0], LONG[1]) / r;
  const joints: { u: number; chance: number }[] = [];
  for (let a = -1.45 + next(); a < 1.45; a += next()) joints.push({ u: Math.sin(a), chance: random.next() });
  for (const { u, chance } of joints) {
    if (chance >= 0.9 - 0.25 * above) continue;
    const px = x + r * u;
    sheet.line([px, level(z + one) + bend(u, z), px, level(z) + bend(u, z)], {
      width: 1.1,
      press: 0.5,
      lead: BLUE,
      wobble: 0.1,
      step: 2,
      at: 0.3,
      lasts: 0.1,
    });
  }
}
