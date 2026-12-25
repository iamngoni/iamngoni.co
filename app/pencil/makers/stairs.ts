//
//  iamngoni.dev
//  stairs.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Stairs of dry stone, as they lead down from the hill at Great Zimbabwe. On a wide page they are seen from
 * the side and a little from above. They leave room for big stones with a name on them, and for an opening
 * where something stands on a shelf. On a narrow page each step is seen from the front, with its top above it.
 */
import { clamp, cloud, ease } from "../field";
import type { Random } from "../random";
import { both, outline, type Box } from "../shape";
import type { Sheet } from "../sheet";
import { aloe, drawStones, grass, meadow, rock, stone, Stones } from "../stones";

/** One step: where it begins and ends, and how high its top lies. */
export type Step = readonly [number, number, number];

export interface StairsPlan {
  /** What of it can be seen, from left to right. */
  paper: readonly [number, number];
  /** The highest one comes first, and each other one lies further to the right. */
  steps: readonly Step[];
  ground: number;
  /** The height of a course. The steps are whole courses apart. */
  course: number;
  /** Stones with a name lie here, and nothing else. */
  named: readonly Box[];
  /** An opening that goes down to the ground, and how high the shelf in it lies. */
  niche?: Box;
  shelf?: number;
  /** Seen from the side: how far the tops go back, to the right and up. */
  deep?: readonly [number, number];
  /** Seen from the front: how high the top of the step reaches on the paper, the words on it, and whether it is the highest. */
  tread?: { back: number; words?: Box; first?: boolean };
}

type Moment = (x: number, y: number) => number;

/** The parts of a row that none of the boxes covers. */
export function gaps(from: number, to: number, boxes: readonly Box[], y: number): [number, number][] {
  const out: [number, number][] = [];
  let at = from;
  for (const [x0, y0, x1, y1] of [...boxes].sort((a, b) => a[0] - b[0])) {
    if (y < y0 || y > y1 || x1 <= at || x0 >= to) continue;
    out.push([at, x0]);
    at = x1;
  }
  out.push([at, to]);
  return out.filter(([a, b]) => b - a > 3);
}

/** How many courses lie over the opening in long stones. */
const LINTEL = 1.6;
const lintelOf = ({ niche, course }: StairsPlan): Box | undefined =>
  niche && [niche[0] - 1.7 * course, niche[1] - LINTEL * course, niche[2] + 1.7 * course, niche[1]];

/** Every small stone of the stairs, row by row from the ground up. */
export function layStairs(random: Random, plan: StairsPlan): Stones {
  const { paper, steps, ground, course, named, niche } = plan;
  const stones = new Stones();
  const lintel = lintelOf(plan);
  const rooms = [...named, ...(niche && lintel ? [niche, lintel] : [])];
  const rows = Math.round((ground - steps[0][2]) / course);
  for (let row = 0; row < rows; row++) {
    const y1 = ground - row * course;
    const y0 = y1 - course;
    const middle = (y0 + y1) / 2;
    const last = steps.filter(([, , top]) => top < middle).at(-1)!;
    const to = Math.min(last[1], paper[1] + course * 3);
    for (const [a, b] of gaps(Math.max(steps[0][0], paper[0] - course * 3), to, rooms, middle)) {
      let x = a;
      while (b - x > course * 0.6) {
        const wish = course * (random.next() < 0.72 ? random.uniform(1.4, 2.7) : random.uniform(2.6, 3.8));
        const long = b - x - wish < course * 1.1 ? b - x : wish;
        stone(stones, random, x, x + long, -y1, -y0, 1.05, (along, up) => [along, -up]);
        x += long;
      }
      if (b - x > 3) stone(stones, random, x, b, -y1, -y0, 0.8, (along, up) => [along, -up]);
    }
  }
  return stones;
}

/** The moment at which something is drawn: from the top down, and a little earlier on the left. */
export function steppedAt({ paper, steps, ground }: StairsPlan, x: number, y: number): number {
  const top = steps[0][2];
  const left = Math.max(steps[0][0], paper[0]);
  const right = Math.min(steps.at(-1)![1], paper[1]);
  const down = clamp((y - top) / (ground - top));
  const along = clamp((x - left) / Math.max(1, right - left));
  return 0.05 + 0.8 * (0.78 * down + 0.22 * along);
}

export function drawStairs(sheet: Sheet, plan: StairsPlan): void {
  const { paper, steps, ground, course, named, niche, deep, tread } = plan;
  const random = sheet.random;
  const when: Moment = (x, y) => steppedAt(plan, x, y);
  const last = steps.at(-1)!;
  const left = Math.max(steps[0][0], paper[0] - 30);
  const right = Math.min(last[1], paper[1] + 30);
  const top = steps[0][2];

  // The height of every step in blue, and where it ends
  for (const [x0, x1, y] of deep || tread ? steps : []) {
    const from = Math.max(left, x0);
    sheet.guide(from - 12, y, Math.min(x1 + 44, right + 44), y, { press: 0.46, twice: 0, over: 14, at: Math.max(0, when(from, y) - 0.05), lasts: 0.05 });
    if (deep) sheet.guide(x1, y - 40, x1, y + 16, { press: 0.4, twice: 0, over: 12, at: Math.max(0, when(x1, y) - 0.05), lasts: 0.03 });
  }

  const stones = layStairs(random, plan);
  const stain = cloud(83 + Math.round(right - left) + Math.round(ground), [
    [58, 19],
    [104, 46],
  ]);
  /** It is dark under the edges of the steps, where the weather runs down, at the foot and towards the hill. */
  const tone: Moment = (x, y) => {
    const step = steps.find(([from, to]) => x >= from && x < to) ?? last;
    return (
      0.12 +
      0.2 * Math.exp(-Math.max(0, y - step[2]) / (1.6 * course)) +
      0.52 * ease(0.52, 0.95, stain(x, y)) +
      (deep ? 0.2 * Math.exp(-(x - paper[0]) / 150) : 0) +
      0.12 * ease(ground - 5 * course, ground, y)
    );
  };
  drawStones(
    sheet,
    stones,
    (i) => clamp(tone(...stones.middle(i)) + random.normal(0, 0.11)),
    (i) => clamp(when(...stones.middle(i)) + random.normal(0, 0.006), 0.03, 0.9),
    { width: 1.05 + 0.022 * course, ink: 1.1, detail: 1.15, joint: 0.44, lasts: 0.008 },
  );

  const lintel = lintelOf(plan);
  const rooms = [...named, ...(niche && lintel ? [niche, lintel] : [])];
  const covered = (x: number, y: number) => rooms.some((b) => x > b[0] - 1 && x < b[2] + 1 && y > b[1] - 1 && y < b[3] + 1);
  const stands: Moment = (x, y) => {
    if (y > ground - 1 || x > last[1] - 2) return 0;
    const step = steps.find(([from, to]) => x >= from && x < to);
    return step && y > step[2] + 2 && !covered(x, y) ? tone(x, y) : 0;
  };
  for (const [angle, above, most, gap] of [
    [-56, 0.22, 0.42, 4],
    [-36, 0.46, 0.42, 4.2],
  ]) {
    sheet.shade(stands, {
      angle,
      above,
      most,
      gap,
      span: 0.5,
      width: 1.9,
      box: [left, top, right, ground],
      reach: [18, 56],
      when: (x, y) => when(x, y) + 0.03,
    });
  }

  if (deep) drawTops(sheet, plan, deep, left, when);
  if (tread) drawTread(sheet, plan, tread, [left, right], when);
  if (niche && lintel) drawNiche(sheet, plan, niche, lintel, when);

  // The ground, with grass on it wherever a wall stands there
  const land = deep ? last[1] + deep[0] : right;
  if (!tread) {
    sheet.guide(left - 8, ground, Math.min(land + 80, paper[1] + 20), ground, { press: 0.42, twice: 0, over: 20, at: 0.8, lasts: 0.08 });
    for (const [a, b] of gaps(left + 16, land - 4, niche ? [niche] : [], ground - 1)) {
      meadow(sheet, a, b, Math.round((b - a) / 22), ground + 3, { tall: [6, 17], press: 0.46, when: () => random.uniform(0.86, 0.98) });
    }
    for (let i = 0; i < 8; i++) {
      const x = random.uniform(left, land - 60);
      const y = ground + random.uniform(9, 19);
      sheet.line([x, y, x + random.uniform(30, 120), y + random.normal(0, 1)], { width: 1.2, press: 0.26, wobble: 0.8, at: 0.95, lasts: 0.02 });
    }
  }
  if (!deep) return;
  // Behind the last step the valley begins
  const beside = paper[1] - land;
  if (beside > 70) {
    const high = Math.min(136, 0.98 * beside);
    aloe(sheet, land + 0.56 * beside, ground + 4, high, 0.88, 0.25, 0.95);
    rock(sheet, land + 0.2 * beside, ground + 9, 1.5 * course, 0.95, 0.72);
  }
}

/** The flat stones on every step with their ends, and the sides that people climb, seen from the right and above. */
function drawTops(sheet: Sheet, { steps, ground, course }: StairsPlan, [dx, dy]: readonly [number, number], left: number, when: Moment): void {
  const random = sheet.random;
  const j = (by: number) => random.normal(0, by);
  steps.forEach(([x0, x1, y], i) => {
    const from = Math.max(x0, left);
    const start = i ? from + dx : from;
    let x = from;
    let back = y + dy + j(0.7);
    while (x < x1 - 1) {
      const wish = random.uniform(2.6, 5.6) * course;
      const end = x1 - x - wish < 2 * course ? x1 : x + wish;
      const at = when(x, y);
      const next = y + dy + j(0.7);
      const over = end === x1 ? 2.5 : 0;
      // Its front edge, its far edge and the joint to the next one
      sheet.line([x + (x === from ? 0 : 1.4), y + j(0.5), end + over, y + j(0.5)], {
        width: 1.8,
        press: 0.86 * random.uniform(0.86, 1.08),
        wobble: 0.5,
        rise: 0.08,
        fall: 0.12,
        least: 0.45,
        at,
        lasts: 0.012,
      });
      const a = Math.max(start, x + dx + 1);
      if (end + dx - a > 4) {
        sheet.line([a, back, end + dx + over, next], { width: 1.3, press: 0.56, wobble: 0.5, fall: 0.2, least: 0.4, at: at + 0.01, lasts: 0.012 });
      }
      if (end < x1) {
        sheet.line([end, y, end + dx, next], { width: 1.2, press: 0.5, wobble: 0.3, step: 4, at: at + 0.012, lasts: 0.006 });
      }
      if (random.next() < 0.4 && end - x > 50) {
        const g = x + random.uniform(0.3, 0.7) * (end - x);
        sheet.line([g, y + dy * 0.5, g + random.uniform(6, 16), y + dy * 0.5 + j(0.6)], { width: 1, press: 0.26, wobble: 0.2, step: 3, at: at + 0.02, lasts: 0.004 });
      }
      x = end;
      back = next;
    }

    // Course by course down to the next step
    const foot = steps[i + 1]?.[2] ?? ground;
    let lean = 2.5;
    for (let h = y; h < foot - 2; h += course) {
      const low = Math.min(foot, h + course);
      const at = when(x1, h) + 0.01;
      const push = j(1.1);
      const far = x1 + dx + lean;
      sheet.line([x1 + push, h + 1, x1 + push + j(0.6), low - 0.6], { width: 1.7, press: 0.84, wobble: 0.3, step: 4, least: 0.5, at, lasts: 0.008 });
      sheet.line([far + j(0.6), h + dy + 0.6, far + j(0.6), low + dy], { width: 1.3, press: 0.62, wobble: 0.3, step: 4, least: 0.5, at, lasts: 0.008 });
      sheet.line([x1 + push, h, far, h + dy], { width: 1.3, press: 0.62, wobble: 0.3, step: 4, at, lasts: 0.006 });
      if (random.next() < 0.3) {
        const k = random.uniform(0.3, 0.7);
        sheet.line([x1 + dx * k, h + dy * k, x1 + dx * k, low + dy * k], { width: 1.1, press: 0.46, wobble: 0.2, step: 3, at: at + 0.01, lasts: 0.004 });
      }
      lean = 0;
    }
    sheet.hatch(outline([x1, y, x1 + dx, y + dy, x1 + dx, foot + dy, x1, foot]), {
      angle: -62,
      gap: 4.6,
      press: 0.24,
      width: 1.4,
      inset: 0.7,
      when: when(x1, y) + 0.03,
      lasts: 0.008,
    });
    if (!i) return;
    // The step above throws a little shade on this one, and grass has come up where they meet
    sheet.hatch(outline([x0 + 1, y, x0 + dx, y + dy, x0 + dx + 24, y + dy, x0 + 15, y]), {
      angle: -30,
      gap: 2.8,
      press: 0.46,
      width: 1.4,
      inset: 0.3,
      when: when(x0, y) + 0.03,
      lasts: 0.008,
    });
    if (random.next() < 0.8) {
      grass(sheet, x0 + dx + random.uniform(3, 9), y + dy * 0.35, { tall: [6, 14], press: 0.5, when: when(x0, y) + 0.06 });
    }
  });
}

/** The top of a step that lies in front of whoever climbs down: its joints run towards the middle of the page. */
function drawTread(
  sheet: Sheet,
  { steps: [[, , y]] }: StairsPlan,
  { back, words, first }: { back: number; words?: Box; first?: boolean },
  [left, right]: readonly [number, number],
  when: Moment,
): void {
  const random = sheet.random;
  const middle = (left + right) / 2;
  const far = (x: number) => middle + (x - middle) * 0.86;
  const at = when(left, y);
  for (let x = left + random.uniform(10, 50); x < right; x += random.uniform(0.6, 1.5) * 78) {
    const end = far(x);
    // No joint runs through the words
    if (words && Math.min(x, end) < words[2] + 10 && Math.max(x, end) > words[0] - 10) continue;
    sheet.line([x, y - 1, end, back + 3], { width: 1.15, press: 0.42, wobble: 0.5, fall: 0.5, at: at + 0.02, lasts: 0.02 });
  }
  let x = left;
  while (x < right) {
    const end = Math.min(right, x + random.uniform(60, 150));
    sheet.line([x + 1, y + random.normal(0, 0.6), end, y + random.normal(0, 0.6)], { width: 1.9, press: 0.86, wobble: 0.5, rise: 0.08, fall: 0.12, least: 0.45, at, lasts: 0.02 });
    x = end;
  }
  if (first) {
    sheet.line([left, back + 2, right, back + 2], { width: 1.2, press: 0.4, wobble: 0.8, at, lasts: 0.04 });
    return;
  }
  // The step behind it throws its shade on it
  sheet.hatch(outline([left, back + 1, right, back + 1, right, back + 7, left, back + 6]), {
    angle: -38,
    gap: 3.6,
    press: 0.4,
    width: 1.5,
    inset: 0.3,
    when: at,
    lasts: 0.01,
  });
}

/** An opening in the wall, seen a little from the right: long stones over it, its left side, and a shelf of one stone. */
function drawNiche(
  sheet: Sheet,
  { course, shelf }: StairsPlan,
  [x0, y0, x1, y1]: Box,
  [left, high, right]: Box,
  when: Moment,
): void {
  const random = sheet.random;
  const j = (by: number) => random.normal(0, by);
  const at = when(x0, y0);
  const long = right - left;
  const parts = long > 420 ? 3 : 2;
  const stones = new Stones();
  let x = left;
  for (let i = 0; i < parts; i++) {
    const end = i === parts - 1 ? right : left + (long * (i + 1 + random.uniform(-0.12, 0.12))) / parts;
    stone(stones, random, x, end, -y0, -high, 0.5, (along, up) => [along, -up]);
    x = end;
  }
  for (let i = 0; i < parts; i++) {
    const rim = [...stones.rim(i)];
    const face = outline(rim);
    sheet.line([...rim, rim[0], rim[1]], { width: 1.6, press: 0.8, wobble: 0.5, least: 0.5, step: 5, at: at + 0.01 * i, lasts: 0.02 });
    const [a, b, c, d] = face.bounds;
    const dark = random.uniform(0.2, 0.34);
    sheet.hatch(face, { angle: -56, gap: 4.6, press: dark, width: 1.7, inset: 1, when: at + 0.03, lasts: 0.01, miss: 0.1, vary: 0.35 });
    sheet.hatch(both(face, outline([a, d - 0.4 * (d - b), c, d - 0.4 * (d - b), c, d, a, d])), { angle: -48, gap: 3.4, press: 0.42, width: 1.6, inset: 0.8, when: at + 0.03, lasts: 0.01 });
  }

  const deep = Math.min(15, course);
  // Its edges, course by course, and the side of it that can be seen
  for (let y = y0; y < y1 - 2; y += course) {
    const low = Math.min(y1, y + course);
    for (const [edge, press] of [
      [x0, 0.8],
      [x1, 0.8],
    ]) {
      const push = j(0.9);
      sheet.line([edge + push, y + 0.6, edge + push + j(0.5), low - 0.4], { width: 1.6, press, wobble: 0.3, step: 4, least: 0.5, at: when(edge, y), lasts: 0.008 });
    }
    if (y > y0) {
      sheet.line([x0, y, x0 + deep, y - deep * 0.55], { width: 1.1, press: 0.46, wobble: 0.3, step: 4, at: when(x0, y), lasts: 0.005 });
    }
  }
  sheet.line([x0 + deep, y0 + 2, x0 + deep + j(0.5), y1 - deep * 0.55], { width: 1.2, press: 0.5, wobble: 0.6, at: at + 0.02, lasts: 0.03 });
  sheet.hatch(outline([x0, y0, x0 + deep, y0, x0 + deep, y1 - deep * 0.55, x0, y1]), {
    angle: -56,
    gap: 3.4,
    press: 0.42,
    width: 1.5,
    inset: 0.6,
    when: (hx, y) => when(hx, y) + 0.02,
    lasts: 0.006,
  });
  // The long stones throw their shade into it
  sheet.hatch(outline([x0 + deep, y0, x1, y0, x1, y0 + 8, x0 + deep, y0 + 10]), { angle: -52, gap: 3, press: 0.46, width: 1.5, inset: 0.3, when: at + 0.03, lasts: 0.01 });
  sheet.line([x0, y1, x1, y1 + j(0.6)], { width: 1.5, press: 0.66, wobble: 0.6, at: when(x0, y1), lasts: 0.03 });

  if (shelf === undefined) return;
  const thick = 0.72 * course;
  const from = x0 + deep * 0.4;
  const time = when(x0, shelf);
  const slabs = new Stones();
  stone(slabs, random, from, x1 - 1, -(shelf + thick), -shelf, 0.3, (along, up) => [along, -up]);
  drawStones(sheet, slabs, () => 0.42, () => time, { width: 1.5, ink: 1.15, joint: 0.6, detail: 0, lasts: 0.03 });
  sheet.line([from, shelf, x1 - 1, shelf], { width: 1.7, press: 0.84, wobble: 0.5, at: time, lasts: 0.03 });
  sheet.hatch(outline([from, shelf, x1, shelf, x1, shelf + thick, from, shelf + thick]), { angle: -56, gap: 4, press: 0.36, width: 1.4, inset: 0.8, when: time + 0.02, lasts: 0.01 });
}
