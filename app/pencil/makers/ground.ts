//
//  iamngoni.dev
//  ground.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * What the other drawings stand on: lines on the ground with grass, the low wall at the foot of every
 * page, and the narrow one that is laid along the top of a phone while a post is read.
 */
import { clamp } from "../field";
import { BLUE } from "../leads";
import { rim, smallStones } from "../masonry";
import { Random } from "../random";
import type { Box } from "../shape";
import type { Sheet } from "../sheet";
import { meadow, ring } from "../stones";

export interface GroundStyle {
  /** Tufts of grass for every hundred units. */
  grass?: number;
  tall?: readonly [number, number];
  /** Lines of shade under what stands here. */
  shade?: number;
  press?: number;
  /** Where the grass and the shade begin and end. */
  from?: number;
  to?: number;
  past?: number;
}

/** A blue line from side to side, and what grows on it. */
export function drawGround(sheet: Sheet, width: number, y: number, style: GroundStyle = {}): void {
  const { grass = 0, tall = [6, 18], shade = 0, press = 0.52, from = 0, to = width, past = 6 } = style;
  const random = sheet.random;
  sheet.guide(0, y, width, y, { press, over: past, at: 0, lasts: 0.3 });
  const middle = (from + to) / 2;
  for (let i = 0; i < shade; i++) {
    sheet.line([random.uniform(from, middle), y + 2 + i * 2, random.uniform(middle, to), y + 2 + i * 2], {
      width: 1.7,
      press: 0.5 - 0.09 * i,
      wobble: 0.6,
      at: 0.85,
      lasts: 0.1,
    });
  }
  meadow(sheet, from, to, Math.round((grass * (to - from)) / 100), y + 3, {
    tall,
    press: 0.46,
    when: () => 0.7 + 0.28 * random.next(),
  });
}

/** One course of stones from `from` to `to`, with joints that never stand on those below. */
function courseOf(random: Random, from: number, to: number, short: number, long: number): number[] {
  const edges = [from];
  while (edges[edges.length - 1] < to) {
    edges.push(edges[edges.length - 1] + random.uniform(short, long));
  }
  return edges;
}

/** The low wall that goes on at the foot of a page: graphite up to `laid`, then only an idea in blue. */
export function drawFoot(sheet: Sheet, width: number, laid: number, ground = 62): void {
  const random = sheet.random;
  const high = 13;
  const end = width * laid;
  const places: Box[] = [];
  const next: { place: Box; far: number }[] = [];
  for (let c = 0; c < 4; c++) {
    const edges = courseOf(random, -6 - random.uniform(0, 20), width + 6, 17, 34);
    const until = end - c * 26 + random.normal(0, 7);
    for (let i = 0; i + 1 < edges.length; i++) {
      const place: Box = [edges[i], ground - (c + 1) * high + 0.5, edges[i + 1], ground - c * high];
      const middle = (edges[i] + edges[i + 1]) / 2;
      if (middle < until) places.push(place);
      else if (middle < until + 170 - c * 20) next.push({ place, far: edges[i] - until });
    }
  }
  smallStones(
    sheet,
    places,
    () => clamp(0.18 + random.normal(0, 0.12)),
    (i) => 0.1 + (0.6 * places[i][0]) / Math.max(end, 1),
    { ink: 0.92, joint: 0.32 },
  );
  for (const { place, far } of next) {
    if (random.next() < 0.82 - far / 260) {
      ring(sheet, rim(random, place, 0.7), { press: 0.46, width: 1.1, at: 0.8, lasts: 0.06 });
    }
  }
  for (const c of [0, 4]) {
    sheet.guide(-6, ground - c * high, width + 6, ground - c * high, {
      press: 0.5,
      over: 2,
      at: 0,
      lasts: 0.2,
    });
  }
  const zig: number[] = [];
  const n = Math.max(2, Math.floor((width - end) / 13));
  for (let i = 0; i <= 2 * n; i++) {
    zig.push(end - 90 + ((width + 96 - end) * i) / (2 * n), ground - 4 * high - 3 - (i % 2 ? 9 : 0));
  }
  sheet.line(zig, {
    width: 1.2,
    press: 0.42,
    lead: BLUE,
    wobble: 0.2,
    rise: 0.2,
    fall: 0.1,
    least: 0.2,
    step: 3,
    at: 0.85,
    lasts: 0.1,
  });
  meadow(sheet, 0, end, Math.floor(end / 26), ground + 3, { tall: [5, 14], when: 0.9 });
}

export interface PathPlan {
  width: number;
  ground: number;
  /** Where new parts of the post begin, as shares of the way. */
  marks: readonly number[];
}

/** Where its stones lie. They are the same for what is read and for what is still to come. */
function stonesOn({ width, ground }: PathPlan): Box[] {
  const random = new Random(Math.round(width));
  return [0, 1].flatMap((c) => {
    const edges = courseOf(random, 0, width - 12, 12, 24);
    edges[edges.length - 1] = width;
    return edges
      .slice(1)
      .map((x, i): Box => [edges[i] + 0.4, ground - (c + 1) * 8, x - 0.4, ground - c * 8]);
  });
}

/** The sign of a new part: one tooth on top of the wall. */
const tooth = (x: number, ground: number) => [x - 6, ground - 17, x, ground - 25, x + 6, ground - 17];

/** On a phone a post's wall is laid from left to right. A stroke's time is its share of the way. */
export function drawPath(sheet: Sheet, plan: PathPlan): void {
  const { width, ground, marks } = plan;
  const random = sheet.random;
  const places = stonesOn(plan);
  sheet.guide(-14, ground, width + 14, ground, { press: 0.55, over: 2, at: 0, lasts: 0 });
  smallStones(
    sheet,
    places,
    () => clamp(0.24 + random.normal(0, 0.12)),
    (i) => clamp(places[i][0] / width, 0, 0.98),
    { ink: 1.3, width: 1.2, joint: 0.5, lasts: 0.006 },
  );
  for (const share of marks) {
    sheet.line(tooth(width * share, ground), {
      width: 1.5,
      press: 0.85,
      wobble: 0.2,
      step: 2,
      at: share,
      lasts: 0.01,
    });
  }
}

/** The part of the way that is still to come, in light blue. */
export function drawPathRest(sheet: Sheet, plan: PathPlan, read: number): void {
  const { width, ground, marks } = plan;
  // All of them are drawn, and then only the right ones kept, so that no stone changes on the way
  stonesOn(plan).forEach((place, i) => {
    ring(sheet, rim(new Random(i + 1), place, 0.5), { press: 0.4, width: 1, at: 0, lasts: 0.4 });
  });
  for (const share of marks) {
    sheet.line(tooth(width * share, ground), {
      width: 1.5,
      press: 0.85,
      lead: BLUE,
      wobble: 0.2,
      step: 2,
      at: 0,
      lasts: 0.4,
    });
  }
  sheet.sift((x) => x > width * read);
}

/** The blue loop of the hand around the filter that is chosen. */
export function drawLoop(sheet: Sheet, width: number, height: number): void {
  const cx = width / 2;
  const cy = height / 2;
  const path: number[] = [];
  for (let i = 0; i < 60; i++) {
    const a = -2.6 + (6.7 * i) / 59;
    path.push(cx + Math.cos(a) * (cx - 3), cy + Math.sin(a) * (cy - 5 + 0.8 * a));
  }
  sheet.line(path, {
    width: 1.9,
    press: 0.85,
    lead: BLUE,
    wobble: 0.8,
    rise: 0.05,
    fall: 0.1,
    least: 0.5,
    lasts: 0.9,
  });
}

/** Blue lines from the names of a post's parts to their bands of zigzag. */
export function drawLeads(sheet: Sheet, lines: readonly (readonly number[])[]): void {
  for (const line of lines) {
    sheet.line(line, {
      width: 1.35,
      press: 0.55,
      lead: BLUE,
      wobble: 0.3,
      rise: 0.05,
      fall: 0.1,
      lasts: 0.6,
    });
  }
}
