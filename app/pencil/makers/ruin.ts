//
//  iamngoni.dev
//  ruin.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * A piece of dry stone wall seen from the front, for something to stand on. It comes in from the edge of
 * the page and has fallen down where it ends. Below its top it leaves room for bands of chevrons, as the
 * great wall does. The stones come one after the other, so it can be laid as slowly as somebody scrolls.
 */
import { clamp, cloud, ease } from "../field";
import { Drift, type Random } from "../random";
import { box, type Box } from "../shape";
import type { Sheet } from "../sheet";
import { drawStones, meadow, rock, stone, Stones } from "../stones";

export interface RuinPlan {
  /** What of it can be seen, from left to right. */
  paper: readonly [number, number];
  /** Where it begins and ends on the ground. Outside of the paper it simply goes on. */
  from: number;
  to: number;
  /** How much shorter the top is than the foot, on the left and on the right. */
  fallen: readonly [number, number];
  /** The height of a course, about. */
  course: number;
  /** The ground. The wall's upper edge is at 0. */
  ground: number;
  /** Room for the weeks: left, top, right, bottom. All of them are equally high. */
  bands: readonly Box[];
  /** 1 when it is laid from left to right. */
  way: 1 | -1;
}

/** The courses between two heights, the lowest one first. */
function rows(top: number, foot: number, course: number): [number, number][] {
  const n = Math.max(1, Math.round((foot - top) / course));
  const high = (foot - top) / n;
  return Array.from({ length: n }, (_, i): [number, number] => [foot - (i + 1) * high, foot - i * high]);
}

/** The moment at which a stone is laid: the wall grows from one side, and its foot is always ahead. */
export function laidAt({ paper, from, to, ground, way }: RuinPlan, x: number, y: number): number {
  const left = Math.max(from, paper[0]);
  const right = Math.min(to, paper[1]);
  const along = clamp((way > 0 ? x - left : right - x) / Math.max(1, right - left));
  const up = clamp((ground - y) / ground);
  return 0.06 + (0.74 * (along + 0.5 * up)) / 1.5;
}

/** Where the wall ends in a course, on the left and on the right. The ends go up in steps, as they do when a wall falls. */
function endsOf(random: Random, { from, to, fallen, course, ground }: RuinPlan): (y: number, course: number) => [number, number] {
  const ragged = [new Drift(random, 1.3), new Drift(random, 1.3)];
  return (y, c) => {
    const up = clamp((ground - y) / ground);
    const step = (side: 0 | 1) => (fallen[side] ? fallen[side] * up ** 1.15 + course * 0.9 * ragged[side].at(c) : 0);
    return [from + step(0), to - step(1)];
  };
}

/** Every stone of the wall. None lies where a band is, and each course is full from end to end. */
export function layRuin(random: Random, plan: RuinPlan): Stones {
  const { paper, course, ground, bands } = plan;
  const ends = endsOf(random, plan);
  const stones = new Stones();
  const [top, foot] = bands.length ? [bands[0][1], bands[0][3]] : [ground / 2, ground / 2];
  const courses = [...rows(foot, ground, course), ...(bands.length ? rows(top, foot, course) : []), ...rows(0, top, course)];
  courses.forEach(([y0, y1], c) => {
    const middle = (y0 + y1) / 2;
    const [left, right] = ends(middle, c);
    // What is left of this course between the bands
    let start = Math.max(left, paper[0] - course * 3);
    const parts: [number, number][] = [];
    for (const [a, low, b, high] of bands) {
      if (middle < low || middle > high) continue;
      parts.push([start, a]);
      start = b;
    }
    parts.push([start, Math.min(right, paper[1] + course * 3)]);
    for (const [a, b] of parts) {
      let x = a;
      while (b - x > course * 0.7) {
        const wish = course * (random.next() < 0.72 ? random.uniform(1.5, 2.9) : random.uniform(2.7, 3.9));
        // The last one fills what is left
        const long = b - x - wish < course * 1.1 ? b - x : wish;
        stone(stones, random, x, x + long, -y1, -y0, 1.05, (along, up) => [along, -up]);
        x += long;
      }
    }
  });
  return stones;
}

export function drawRuin(sheet: Sheet, plan: RuinPlan): void {
  const { paper, from, to, fallen, course, ground, bands, way } = plan;
  const random = sheet.random;
  const edge = [Math.max(from, paper[0] - 30), Math.min(to, paper[1] + 30)];
  // Blue lines where its courses will be, before the first stone comes
  for (const y of new Set([0, ...bands.flatMap(([, low, , high]) => [low, high]), ground])) {
    const up = (ground - y) / ground;
    const [a, b] = [from + fallen[0] * up, to - fallen[1] * up];
    sheet.guide(Math.max(a, edge[0]) - 8, y, Math.min(b, edge[1]) + 8, y, { press: 0.42, twice: 0, over: 18, at: 0, lasts: 0.05 });
  }
  const stones = layRuin(random, plan);

  const stain = cloud(31 + Math.round(paper[1] - paper[0]) + Math.round(from), [
    [52, 17],
    [96, 40],
  ]);
  const when = (x: number, y: number) => laidAt(plan, x, y);
  // It is dark where it goes off the page, and where the weather has run down it for eight hundred years
  const side = (x: number) => Math.exp(-(way > 0 ? x - paper[0] : paper[1] - x) / (0.11 * (paper[1] - paper[0])));
  const tone = (x: number, y: number) =>
    0.16 + 0.36 * side(x) + 0.5 * ease(0.56, 0.96, stain(x, y)) + 0.14 * ease(ground * 0.62, ground, y);
  drawStones(
    sheet,
    stones,
    (i) => {
      const [x, y] = stones.middle(i);
      return clamp(tone(x, y) + random.normal(0, 0.12));
    },
    (i) => {
      const [x, y] = stones.middle(i);
      return clamp(when(x, y) + random.normal(0, 0.006), 0.05, 0.86);
    },
    { width: 1.05 + 0.024 * course, ink: 1.12, detail: 1.25, joint: 0.44, lasts: 0.008 },
  );

  const stands = (x: number, y: number) => {
    if (y < 1 || y > ground - 1 || bands.some((b) => x > b[0] - 2 && x < b[2] + 2 && y > b[1] && y < b[3])) return 0;
    const up = (ground - y) / ground;
    return x > from + fallen[0] * up + 8 && x < to - fallen[1] * up - 8 ? tone(x, y) : 0;
  };
  for (const [angle, above, most, gap] of [
    [-56, 0.2, 0.44, 4],
    [-36, 0.44, 0.44, 4.2],
  ]) {
    sheet.shade(stands, {
      angle,
      above,
      most,
      gap,
      span: 0.5,
      width: 1.9,
      box: [edge[0], 0, edge[1], ground],
      reach: [18, 60],
      when: (x, y) => when(x, y) + 0.03,
    });
  }

  for (const [x0, y0, x1, y1] of bands) {
    // The band lies a little deeper than the stones above it
    sheet.hatch(box(x0, y0 + 0.5, x1, y0 + 6), {
      angle: -52,
      gap: 3.4,
      press: 0.5,
      width: 1.4,
      inset: 0.2,
      when: (x) => when(x, y0) + 0.02,
      lasts: 0.004,
    });
    for (const x of [x0, x1]) {
      sheet.line([x, y0 + 1, x, y1 - 1], { width: 1.3, press: 0.6, wobble: 0.4, step: 4, at: when(x, y0), lasts: 0.01 });
    }
  }

  // Grass along the foot, and the stones that lie where the wall has ended
  meadow(sheet, edge[0] + 20, edge[1] - 10, Math.round((edge[1] - edge[0]) / 24), ground + 3, {
    tall: [6, 18],
    press: 0.46,
    when: () => random.uniform(0.82, 0.98),
  });
  ([-1, 1] as const).forEach((side, i) => {
    if (!fallen[i]) return;
    const end = side < 0 ? from : to;
    for (let k = 0; k < 4; k++) {
      rock(sheet, end + side * random.uniform(-0.3, 1.5) * course * 2, ground + random.uniform(3, 13), random.uniform(1, 2) * course, 0.86 + 0.02 * k, 0.72);
    }
  });
  for (let i = 0; i < 7; i++) {
    const x = random.uniform(edge[0], edge[1] - 80);
    const y = ground + random.uniform(8, 18);
    sheet.line([x, y, x + random.uniform(30, 110), y + random.normal(0, 1)], { width: 1.2, press: 0.26, wobble: 0.8, at: 0.95, lasts: 0.02 });
  }
}
