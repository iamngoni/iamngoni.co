//
//  iamngoni.dev
//  passage.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The narrow passage between the two great walls, with the light at its bend. It stands between the
 * posts and the poems of the home page. Its paper is 400 wide and 600 high.
 */
import { between, clamp, cloud, ease, type Field } from "../field";
import { BLUE } from "../leads";
import { Drift } from "../random";
import { Sheet } from "../sheet";
import { course, drawStones, stone, Stones, View } from "../stones";

export const PASSAGE = [400, 600] as const;

const [WIDTH, HEIGHT] = PASSAGE;
const VIEW = new View(400, 196, 424, 1.6);
const BEND = 34;
const COURSE = 0.135;

/** How far the path has turned to the right at this distance. */
const middle = (d: number) => ((d * d) / (2 * BEND)) * (1 + 0.1 * Math.sin(d * 0.6));

interface Side {
  /** -1 is on the left. */
  side: -1 | 1;
  /** Its distance from the middle of the path, its height, and how far it leans away. */
  off: number;
  tall: number;
  lean: number;
}

const LEFT: Side = { side: -1, off: -0.66, tall: 8.6, lean: 0.04 };
const RIGHT: Side = { side: 1, off: 0.6, tall: 9.6, lean: 0.034 };

const see = (wall: Side, d: number, z: number) =>
  VIEW.at(middle(d) + wall.off + wall.side * wall.lean * z, d, z);

const DEPTHS = Array.from({ length: 900 }, (_, i) => 0.8 + (39.2 * i) / 899);

/** Where the right wall goes round the bend: it hides everything behind that. */
function bendOf() {
  let far = 0;
  let least = Infinity;
  DEPTHS.forEach((d, i) => {
    const [x] = see(RIGHT, d, 0);
    if (x < least) {
      least = x;
      far = i;
    }
  });
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < 60; i++) {
    const z = -0.2 + (9.8 * i) / 59;
    let best: [number, number] = [Infinity, 0];
    for (const d of DEPTHS) {
      const point = see(RIGHT, d, z);
      if (point[0] < best[0]) best = point;
    }
    xs.push(best[0]);
    ys.push(-best[1]);
  }
  return { far, middleX: xs[30], hides: (x: number, y: number) => x > between(-y, ys, xs) };
}

/** A wall's upper or lower edge on the paper, as a height for every x. */
function edgeLine(wall: Side, z: number, until: number): (x: number) => number {
  const points = DEPTHS.slice(0, until).map((d) => see(wall, d, z));
  if (wall.side > 0) points.reverse();
  const xs: number[] = [];
  const ys: number[] = [];
  for (const [x, y] of points) {
    if (xs.length && x <= xs[xs.length - 1]) continue;
    xs.push(x);
    ys.push(y);
  }
  return (x) => between(x, xs, ys);
}

export function makePassage(seed = 31): Sheet {
  const sheet = new Sheet(seed);
  const { far, middleX, hides } = bendOf();
  const ragged = cloud(3, [12, 5]);
  /** The edge of the drawing stays loose. */
  const keep = (x: number, y: number) =>
    Math.max(
      (Math.abs(x - WIDTH / 2) / (WIDTH / 2)) * 0.97,
      Math.abs(y - HEIGHT / 2) / (HEIGHT / 2),
    ) +
      (ragged(x, y) - 0.5) * 0.06 <
    0.93;

  for (const wall of [LEFT, RIGHT]) {
    const part = new Sheet(seed + wall.side + 2);
    const random = part.random;
    const last = wall.side < 0 ? 22 : DEPTHS[far] + 0.4;
    const crest = new Drift(random, 0.7);
    // Stones near to us are drawn with a thicker line
    const near = [1.7, 3.2, 6, 99].map((until) => ({
      until,
      stones: new Stones(),
      tones: [] as number[],
      times: [] as number[],
    }));
    for (let c = 0; c <= Math.floor(wall.tall / COURSE); c++) {
      const z = c * COURSE;
      for (const [from, to] of course(random, last - 0.85, 0.24, 0.46)) {
        const a = Math.max(from, 0) + 0.85;
        const b = Math.min(to, last - 0.85) + 0.85;
        if (b - a <= 0.06 || z + 0.1 >= wall.tall + 0.12 * crest.at(a) + 0.1 * crest.at(a * 4)) continue;
        const d = (a + b) / 2;
        const [x, y] = see(wall, d, z + COURSE / 2);
        if (x < 1 || x >= WIDTH - 1 || y < 1 || y >= HEIGHT - 1 || !keep(x, y)) continue;
        if (wall.side < 0 && hides(x, y)) continue;
        const group = near.find((g) => d < g.until) ?? near[3];
        stone(group.stones, random, a, b, z, z + COURSE, 1.2, (along, up) => see(wall, along, up));
        const deep = clamp((d - 1) / 8);
        group.tones.push((wall.side < 0 ? 0.74 - 0.4 * deep : 0.52 - 0.34 * deep) + (z < 0.5 ? 0.16 : 0));
        group.times.push(0.1 + (0.62 * z) / 9.6 + 0.06 * deep);
      }
    }
    near.forEach(({ stones, tones, times }, i) => {
      drawStones(
        part,
        stones,
        (n) => clamp(tones[n] + random.normal(0, 0.08)),
        (n) => times[n],
        { width: [1.9, 1.55, 1.2, 0.85][i], detail: 1.2, joint: 0.42 },
      );
    });

    const foot = edgeLine(wall, 0, wall.side > 0 ? far + 1 : 700);
    const top = edgeLine(wall, wall.tall, wall.side > 0 ? far + 1 : 700);
    const stain = cloud(9 + wall.side, [[26, 16], 7]);
    const tone: Field = (x, y) => {
      const ground = foot(x);
      if (y >= ground || y <= top(x) || hides(x, y) !== wall.side > 0 || !keep(x, y)) return 0;
      const light = Math.exp(-(((x - middleX) / 80) ** 2));
      const patch = stain(x, y);
      const base =
        wall.side < 0
          ? 0.5 - 0.42 * light + 0.4 * ease(0.55, 0.95, patch)
          : 0.2 - 0.18 * light + 0.3 * ease(0.7, 0.95, patch);
      return clamp(base + 0.16 * ease(80, 0, ground - y));
    };
    for (const [angle, above, span, most, gap] of [
      [-58, 0.16, 0.7, 0.36, 4.4],
      [-38, 0.5, 0.45, 0.4, 4.6],
    ]) {
      part.shade(tone, {
        angle,
        above,
        span,
        most,
        gap,
        width: 2,
        box: [0, 0, WIDTH, HEIGHT],
        when: (_x, y) => 0.22 + 0.6 * clamp((HEIGHT - y) / HEIGHT),
      });
    }
    if (wall.side < 0) part.hide(hides);
    sheet.join(part.sift(keep));
  }

  sheet.join(floor(seed + 9, hides, keep));
  const guide = (wall: Side, z: number, from: number, to: number, step: number) => {
    const path: number[] = [];
    for (let i = from; i < to; i += step) path.push(...see(wall, DEPTHS[i], z));
    sheet.line(path, { width: 1.4, press: 0.5, lead: BLUE, wobble: 0.7, at: 0, lasts: 0.08 });
  };
  for (const z of [0, LEFT.tall]) guide(LEFT, z, 20, 420, 20);
  for (const z of [0, RIGHT.tall]) guide(RIGHT, z, 20, far + 30, 14);
  sheet.guide(40, VIEW.horizon, WIDTH - 30, VIEW.horizon, { press: 0.5, at: 0, lasts: 0.06 });
  return sheet.hide((x, y) => x < 0 || y < -22 || y > HEIGHT + 60);
}

/** Flat stones, worn and uneven. */
function floor(
  seed: number,
  hides: (x: number, y: number) => boolean,
  keep: (x: number, y: number) => boolean,
): Sheet {
  const sheet = new Sheet(seed);
  const random = sheet.random;
  const see_ = (x: number, d: number) => VIEW.at(middle(d) + x, d, 0);
  for (let d = 1.25; d < 13; ) {
    const step = random.uniform(0.26, 0.48);
    const at = 0.06 + (0.05 * d) / 13;
    const joint: number[] = [];
    for (let i = 0; i < 6; i++) joint.push(...see_(-0.62 + (1.18 * i) / 5, d + random.normal(0, 0.05)));
    sheet.line(joint, { width: between(d, [1, 9], [1.6, 0.8]), press: 0.62, at, lasts: 0.01 });
    for (let n = random.integer(1, 3); n > 0; n--) {
      const x = random.uniform(-0.5, 0.5);
      sheet.line([...see_(x, d), ...see_(x + random.normal(0, 0.05), d + step)], {
        width: between(d, [1, 9], [1.5, 0.8]),
        press: 0.55,
        wobble: 0.4,
        at: at + 0.02,
        lasts: 0.01,
      });
    }
    d += step;
  }
  const foot = edgeLine(LEFT, 0, 700);
  const worn = cloud(41, [12, 5]);
  sheet.shade(
    (x, y) =>
      y > VIEW.horizon && y > foot(x) + 1 && !hides(x, y) && keep(x, y)
        ? 0.22 + (worn(x, y) > 0.7 ? 0.25 : 0)
        : 0,
    {
      angle: -8,
      gap: 5,
      above: 0.15,
      span: 0.6,
      most: 0.4,
      width: 1.8,
      box: [0, VIEW.horizon, WIDTH, HEIGHT],
      when: 0.84,
      bow: 0.8,
    },
  );
  return sheet.hide(hides).sift(keep);
}
