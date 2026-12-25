//
//  iamngoni.dev
//  closing.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The end of the home page: the great wall from outside with its chevron band. What has been built
 * stands there in graphite, stone by stone up to yesterday. Where it goes from here there are only
 * blue guide lines. Its paper is 1440 wide and 900 high; the wall goes on to the right for wide screens.
 */
import { between, clamp, cloud, ease, type Field } from "../field";
import { Drift } from "../random";
import { outline } from "../shape";
import { BLUE, Sheet } from "../sheet";
import {
  course,
  drawStones,
  grass,
  GroundPath,
  leaves,
  outward,
  ring,
  RIM,
  rock,
  stone,
  Stones,
  View,
  type Clump,
} from "../stones";
import type { StoneDrawing } from "./opening";

const RIGHT = 1720;
const HEIGHT = 900;
const VIEW = new View(1100, 720, 690);
const TOP = 9.7;
const COURSE = 0.126;
/** The band of chevrons lies between these heights. */
const BAND = [8.45, 9.4] as const;
const ZIG = 0.56;
const HALF = (BAND[1] - BAND[0]) / 2;
/** Every course ends a little further back than the one below it. */
const SLOPE = 0.92;

/** How many stones there is room for, a few less than the wall really has. */
export const CLOSING_ROOM = 8600;

export function makeClosing(laid: number, seed = 12): StoneDrawing {
  const wall = new Sheet(seed);
  let random = wall.random;
  const path = new GroundPath(
    [
      [-29.5, 50.5],
      [-26.6, 47.5],
      [-20.4, 43.2],
      [-11, 37],
      [-2, 31],
      [5.4, 25.2],
      [10.6, 19.8],
      [13.6, 15.2],
      [15, 11.4],
    ],
    1400,
  );
  const long = path.length;
  /** A point on the face of the wall, which leans back a little. */
  const see = (q: number, z: number): [number, number] => {
    const [x, away] = path.at(q);
    const [ox, oy] = path.out(q);
    return VIEW.at(x + ox * z * 0.03, away + oy * z * 0.03, z);
  };
  const slow = new Drift(random, 2.2);
  const quick = new Drift(random, 0.4);
  const crest = (q: number) => TOP + 0.1 * slow.at(q) + 0.06 * quick.at(q);

  // Every place for a stone, and when it is its turn
  const all = new Stones();
  const turn: number[] = [];
  const along: number[] = [];
  const zigzag: boolean[] = [];
  for (let c = 0; c <= Math.floor(TOP / COURSE) + 1; c++) {
    const z = c * COURSE;
    const middle = z + COURSE / 2;
    if (middle > BAND[0] - 0.02 && middle < BAND[1] + 0.02) continue;
    for (const [from, to] of course(random, long, 0.24, 0.45)) {
      const q0 = Math.max(from, 0);
      const q1 = Math.min(to, long);
      const q = (q0 + q1) / 2;
      if (q1 - q0 <= 0.08 || z + 0.1 >= crest(q)) continue;
      stone(all, random, q0, q1, z, z + COURSE, 1, see);
      turn.push(q + SLOPE * z);
      along.push(q);
      zigzag.push(false);
    }
  }
  for (let i = 0; i < Math.floor(long / ZIG); i++) {
    for (const row of [0, 1]) {
      slantingStone(all, random, i, row, see);
      const q = (i + 0.5) * ZIG;
      turn.push(q + SLOPE * (BAND[0] + (row + 0.5) * HALF));
      along.push(q);
      zigzag.push(true);
    }
  }

  const order: number[] = [];
  const key = turn.map((t) => t + random.normal(0, 0.22));
  for (let i = 0; i < all.count; i++) {
    const [x] = all.middle(i);
    if (x > -8 && x < RIGHT) order.push(i);
  }
  order.sort((a, b) => key[a] - key[b]);
  const room = order.length;
  const n = Math.max(0, Math.min(laid, room));
  const edge = n > 0 ? turn[order[Math.min(n, room - 1)]] : 0;
  const stones = all.pick(order.slice(0, n));

  // What stands
  const stain = cloud(64, [
    [46, 13],
    [90, 30],
  ]);
  const tone: Field = (x, y) =>
    clamp(0.1 + 0.52 * Math.exp(-(x - 95) / 60) + 0.42 * ease(0.74, 0.99, stain(x, y)));
  const time = (i: number) => 0.14 + (0.72 * i) / Math.max(n, 1);
  drawStones(
    wall,
    stones,
    (i) => {
      const [x, y] = stones.middle(i);
      return clamp(tone(x, y) + (zigzag[order[i]] ? 0.34 : 0) + random.normal(0, 0.07));
    },
    time,
    {
      ink: (i) => 0.76 + 0.34 * clamp((VIEW.focal / path.at(along[order[i]])[1] - 20) / 26),
      width: 1.02,
      detail: 0.8,
      joint: 0.3,
    },
  );

  shadeBand(wall, see, edge, (k) => {
    let low = 0;
    let high = n;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (turn[order[middle]] < k) low = middle + 1;
      else high = middle;
    }
    return time(low);
  });

  // The outline of what stands, to shade only that
  const samples = 900;
  const topX: number[] = [];
  const topY: number[] = [];
  const footX: number[] = [];
  const footY: number[] = [];
  for (let i = 0; i < samples; i++) {
    const q = (long * i) / (samples - 1);
    const [tx, ty] = see(q, crest(q));
    const [fx, fy] = see(q, 0);
    topX.push(Math.max(tx, i ? topX[i - 1] + 1e-6 : -Infinity));
    topY.push(ty);
    footX.push(Math.max(fx, i ? footX[i - 1] + 1e-6 : -Infinity));
    footY.push(fy);
  }
  const cutX: number[] = [];
  const cutY: number[] = [];
  for (let i = 0; i < 60; i++) {
    const z = (TOP * i) / 59;
    const [x, y] = see(Math.max(0, edge - SLOPE * z), z);
    cutX.push(x);
    cutY.push(-y);
  }
  const stands: Field = (x, y) =>
    x > topX[0] + 1 &&
    y > between(x, topX, topY) &&
    y < between(x, footX, footY) &&
    x < between(-y, cutY, cutX) - 5
      ? tone(x, y)
      : 0;
  const drawnAt = (x: number, y: number) => 0.16 + 0.72 * clamp((x + (690 - y) * 0.25 - 60) / 1000);
  for (const [angle, above, most, gap] of [
    [-56, 0.22, 0.38, 4.2],
    [-36, 0.44, 0.4, 4.4],
  ]) {
    wall.shade(stands, {
      angle,
      above,
      most,
      gap,
      span: 0.5,
      width: 1.9,
      box: [60, 200, Math.min(RIGHT, Math.max(...cutX) + 20), 780],
      when: drawnAt,
    });
  }
  const side: number[] = [];
  for (let i = 0; i < 30; i++) side.push(...see(0.02, (crest(0.02) * i) / 29));
  wall.line(side, { width: 1.5, press: 0.7, wobble: 0.4, at: 0.15, lasts: 0.02 });

  // Standing stones on top of it
  for (const q of [3.2, 6.4, 8.8, 13, 16.1, 20.6, 24.2, 27.4]) {
    if (q > edge - SLOPE * TOP - 0.4) break;
    standingStone(wall, q, crest(q) - 0.05, see, (x, y) => drawnAt(x, y) + 0.02);
  }

  const sheet = new Sheet(1);
  sheet.join(toCome(seed + 1, all, order, turn, n, edge, long, see));
  sheet.join(
    treesBehind(
      seed + 2,
      (x, y) => y > 560 || (x > topX[0] && y > between(x, topX, topY) + 1),
    ),
  );
  sheet.join(wall);
  sheet.join(groundBefore(seed + 3, (x) => between(x, footX, footY)));
  return { sheet, stones };
}

type See = (q: number, z: number) => [number, number];

/** One stone of the chevron band: it leans to the left or to the right. */
function slantingStone(stones: Stones, random: Sheet["random"], i: number, row: number, see: See): void {
  const z0 = BAND[0] + row * HALF + 0.03;
  const z1 = BAND[0] + (row + 1) * HALF - 0.02;
  const up = i % 2 === 0;
  const px = i * ZIG + 0.03;
  const pz = up ? z0 : z1;
  const qx = (i + 1) * ZIG - 0.03;
  const qz = up ? z1 : z0;
  const d = Math.hypot(qx - px, qz - pz);
  const dx = (qx - px) / d;
  const dz = (qz - pz) / d;
  const thick = 0.062;
  const points: [number, number][] = [];
  for (let k = 0; k < 4; k++) {
    points.push([px + ((qx - px) * k) / 3 - dz * thick, pz + ((qz - pz) * k) / 3 + dx * thick]);
  }
  points.push([qx + dx * 0.01, qz + dz * 0.01]);
  for (let k = 3; k >= 0; k--) {
    points.push([px + ((qx - px) * k) / 3 + dz * thick, pz + ((qz - pz) * k) / 3 - dx * thick]);
  }
  points.push([px - dx * 0.01, pz - dz * 0.01]);
  const at = stones.next();
  // Fourteen points are wanted, so the four corners count twice
  [0, 1, 2, 3, 4, 4, 5, 5, 6, 7, 8, 8, 9, 9].forEach((p, k) => {
    const [x, y] = see(points[p][0] + random.normal(0, 0.008), points[p][1] + random.normal(0, 0.008));
    stones.rims[at + 2 * k] = x;
    stones.rims[at + 2 * k + 1] = y;
  });
}

/** The triangles between the chevrons lie deep in the shade. */
function shadeBand(sheet: Sheet, see: See, edge: number, when: (turn: number) => number): void {
  for (let i = 0; i * ZIG < edge; i++) {
    const up = i % 2 === 0;
    const row = up ? 1 : 0;
    const c = i * ZIG;
    const z0 = BAND[0] + row * HALF;
    const z1 = z0 + HALF;
    const turn = c + SLOPE * z0 + 0.5;
    if (c < 0.6 || turn > edge - 0.5) continue;
    const [base, tip] = up ? [z1 - 0.07, z0 + 0.11] : [z0 + 0.07, z1 - 0.11];
    const points = [...see(c - 0.42, base), ...see(c + 0.42, base), ...see(c, tip)];
    if (points[0] <= 0 || points[0] >= RIGHT) continue;
    sheet.hatch(outline(points), {
      angle: -60,
      gap: 2.2,
      press: 0.62,
      width: 1.4,
      inset: 0,
      when: when(turn),
      lasts: 0.003,
      miss: 0,
    });
  }
}

function standingStone(
  sheet: Sheet,
  q: number,
  z: number,
  see: See,
  when: (x: number, y: number) => number,
): void {
  const random = sheet.random;
  const h = random.uniform(0.7, 1.25);
  const w = random.uniform(0.11, 0.16);
  const lean = random.normal(0, 0.05);
  const p = [
    see(q - w, z),
    see(q - w * 0.8 + lean, z + h),
    see(q + w * 0.7 + lean, z + h + 0.06),
    see(q + w, z),
  ];
  const at = when(p[0][0], p[0][1]);
  [0.8, 0.6, 0.5].forEach((press, i) => {
    sheet.line([...p[i], ...p[i + 1]], {
      width: 1.3,
      press,
      wobble: 0.3,
      over: 1,
      rise: 0.1,
      fall: 0.2,
      at,
      lasts: 0.003,
    });
  });
  for (let i = 0; i < 7; i++) {
    const u = 0.05 + (0.8 * i) / 6;
    const x = p[0][0] + (p[1][0] - p[0][0]) * u;
    const y = p[0][1] + (p[1][1] - p[0][1]) * u;
    const rise = (p[1][1] - p[0][1]) * 0.12;
    sheet.line([x + 0.5, y, x + (p[3][0] - p[0][0]) * 0.5, y + rise], {
      width: 1.1,
      press: 0.5,
      wobble: 0.1,
      step: 2,
      at,
      lasts: 0.001,
    });
  }
}

/** Guide lines all the way, and the next stones, which get fainter the further away they are. */
function toCome(
  seed: number,
  all: Stones,
  order: readonly number[],
  turn: readonly number[],
  laid: number,
  edge: number,
  long: number,
  see: See,
): Sheet {
  const sheet = new Sheet(seed);
  const random = sheet.random;
  for (let i = laid; i < Math.min(order.length, laid + 900); i++) {
    const d = (turn[order[i]] - edge) / 4;
    if (random.next() >= Math.exp(-d * 1.1)) continue;
    ring(sheet, all.rim(order[i]).subarray(0, RIM), {
      width: 1.2,
      press: 0.58 * Math.exp(-d * 0.8),
      at: 0.88 + 0.02 * random.next(),
      lasts: 0.02,
    });
  }
  for (const [z, press] of [
    [0, 0.66],
    [1.52, 0.36],
    [3.04, 0.36],
    [4.56, 0.36],
    [6.08, 0.36],
    [7.6, 0.36],
    [BAND[0], 0.56],
    [BAND[1], 0.56],
    [TOP, 0.66],
  ]) {
    const path: number[] = [];
    for (let i = 0; i < 200; i++) path.push(...see((long * i) / 199, z));
    sheet.line(path, {
      width: 1.5,
      press,
      lead: BLUE,
      wobble: 0.7,
      rise: 0.02,
      fall: 0.04,
      least: 0.5,
      step: 7,
      at: 0.006 * z,
      lasts: 0.1,
    });
  }
  for (let q = Math.max(0, Math.floor((edge - SLOPE * BAND[0]) / ZIG)); q < Math.floor(long / ZIG); q++) {
    for (const row of [0, 1]) {
      const up = q % 2 === 0;
      const a = see(q * ZIG, BAND[0] + (row + (up ? 0 : 1)) * HALF);
      if (a[0] >= RIGHT) continue;
      const b = see((q + 1) * ZIG, BAND[0] + (row + (up ? 1 : 0)) * HALF);
      sheet.line([...a, ...b], {
        width: 1.45,
        press: 0.56,
        lead: BLUE,
        wobble: 0.4,
        over: 3,
        rise: 0.08,
        fall: 0.15,
        least: 0.4,
        step: 5,
        at: 0.9 + 0.06 * clamp((a[0] - 700) / 740),
        lasts: 0.01,
      });
    }
  }
  for (let i = 0; i < 7; i++) {
    const q = edge + 1 + ((long - edge - 1) * i) / 6;
    if (q > long) break;
    const path: number[] = [];
    for (let k = 0; k < 12; k++) path.push(...see(q, -0.3 + ((TOP + 1) * k) / 11));
    sheet.line(path, { width: 1.3, press: 0.34, lead: BLUE, wobble: 0.6, at: 0.05, lasts: 0.06 });
  }
  return sheet;
}

function treesBehind(seed: number, hidden: (x: number, y: number) => boolean): Sheet {
  const sheet = new Sheet(seed);
  const random = sheet.random;
  const clumps: { clump: Clump; order: number }[] = [];
  const branches = [
    [344, 482, 92],
    [462, 452, 96],
    [566, 432, 70],
    [236, 500, 66],
  ].flatMap(([x, y, h]) => [-0.16, 0.08, 0.3].map((lean) => ({ x, y, h, lean })));
  for (const [x, y, radius, count] of [
    [150, 478, 46, 8],
    [236, 444, 60, 13],
    [344, 402, 78, 20],
    [462, 366, 82, 22],
    [560, 372, 58, 12],
    [632, 388, 34, 6],
  ]) {
    for (let i = 0; i < count; i++) {
      const a = random.uniform(0, Math.PI * 2);
      const d = radius * Math.sqrt(random.next()) * 0.95;
      const cy = y + Math.sin(a) * d * 0.7;
      clumps.push({
        clump: [x + Math.cos(a) * d, cy, random.uniform(0.32, 0.54) * radius],
        order: cy + random.normal(0, 12),
      });
    }
  }
  clumps.sort((a, b) => a.order - b.order);
  leaves(
    sheet,
    clumps.map((c) => c.clump),
    {
      light: [0.74, -0.66],
      dense: 1.25,
      size: [3, 5.6],
      when: outward(random, branches.map(({ x, y, h, lean }) => [x + lean * h, y - h * 0.8] as const), 0.66, 0.22),
      seed: 9,
      holes: 0.1,
    },
  );
  for (const { x, y, h, lean } of branches) {
    const mx = x + lean * h * 0.4 + random.normal(0, 2);
    const limb = [x, y, mx, y - h * 0.5, x + lean * h, y - h];
    sheet.line(limb, { width: 2.6, press: 0.8, wobble: 0.8, at: 0.63, lasts: 0.03 });
    sheet.line(
      limb.map((v, i) => (i % 2 ? v : v + 2.4)),
      { width: 1.6, press: 0.6, wobble: 0.8, at: 0.63, lasts: 0.03 },
    );
  }
  return sheet.hide(hidden);
}

function groundBefore(seed: number, foot: (x: number) => number): Sheet {
  const sheet = new Sheet(seed);
  const random = sheet.random;
  for (let i = 0; i < 230; i++) {
    const x = i < 190 ? random.uniform(60, 1080) : random.uniform(1000, i < 216 ? 1360 : 1640);
    const size = between(x, [60, 1080], [0.55, 1.25]);
    grass(sheet, x, foot(x) + random.exponential(9) + 2, {
      tall: [9 * size, 26 * size],
      press: 0.52,
      when: 0.9 + 0.06 * random.next(),
      lean: 0.05,
    });
  }
  for (const [x, w] of [
    [1010, 34],
    [1052, 26],
    [1084, 18],
    [968, 20],
    [330, 14],
    [372, 18],
  ]) {
    rock(sheet, x, foot(x) + 14 + random.uniform(0, 14), w, 0.93);
  }
  for (let i = 0; i < 18; i++) {
    const x = random.uniform(90, 1080);
    const y = foot(x) + random.uniform(16, 44);
    sheet.line([x, y, x + random.uniform(24, 90), y + random.normal(0, 2)], {
      width: 1.2,
      press: 0.28,
      wobble: 0.9,
      at: 0.95,
      lasts: 0.01,
    });
  }
  return sheet;
}

/** The height of the paper this drawing is made for. */
export const CLOSING_HEIGHT = HEIGHT;
