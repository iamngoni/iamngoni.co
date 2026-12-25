//
//  iamngoni.dev
//  opening.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The opening of the home page: the Conical Tower of Great Zimbabwe, the great wall behind it and the
 * tree that shades them. Its paper is 1440 wide and 1010 high; the wall runs on a little further to
 * the right for wide screens. Measures of the world are in metres.
 */
import { between, clamp, cloud, ease, Mask, type Field } from "../field";
import { BLUE, GREY } from "../leads";
import { Drift } from "../random";
import { Sheet } from "../sheet";
import {
  aloe,
  course,
  drawStones,
  grass,
  GroundPath,
  leaves,
  meadow,
  outward,
  rock,
  spline,
  stone,
  Stones,
  View,
  type Clump,
} from "../stones";

/** A drawing whose stones stand for something, in the order in which they are laid. */
export interface StoneDrawing {
  sheet: Sheet;
  stones: Stones;
}

const RIGHT = 1720;
const BOTTOM = 1010;
const TALL = 9.7;
const BASE = 2.78;
const COURSE = 0.128;
const VIEW = new View(1400, 720, 766);
const TOWER = [4.56, 19.6] as const;
/** The side of the tower that looks at us. */
const FACE = -Math.atan2(TOWER[0], TOWER[1]);
const MIDDLE = VIEW.x0 + (VIEW.focal * TOWER[0]) / TOWER[1];

const radius = (z: number) => BASE * (1 - 0.505 * Math.pow(clamp(z / TALL, 0, 1.4), 1.22));
/** The tower grows from the ground up. */
const rise = (z: number) => 0.1 + 0.6 * clamp(z / TALL, 0, 1.1);
const onFace = (angle: number, z: number): [number, number] => {
  const r = radius(z);
  return VIEW.at(TOWER[0] + r * Math.sin(angle), TOWER[1] - r * Math.cos(angle), z);
};

/** The outline of the tower as it is seen: for every height its left and right edge. */
function silhouette() {
  const zs: number[] = [];
  const left: number[] = [];
  const right: number[] = [];
  const level: number[] = [];
  const away = Math.hypot(TOWER[0], TOWER[1]);
  const middle = Math.atan2(TOWER[0], TOWER[1]);
  for (let i = 0; i < 200; i++) {
    const z = -0.6 + ((TALL * 1.36 + 0.6) * i) / 199;
    const r = radius(z);
    const half = Math.asin(r / away);
    const reach = Math.sqrt(away * away - r * r);
    const y = (angle: number) => VIEW.horizon - ((z - VIEW.eye) * VIEW.focal) / (reach * Math.cos(angle));
    zs.push(z);
    left.push(VIEW.x0 + VIEW.focal * Math.tan(middle - half));
    right.push(VIEW.x0 + VIEW.focal * Math.tan(middle + half));
    level.push(-(y(middle - half) + y(middle + half)) / 2);
  }
  return { zs, left, right, level };
}

export function makeOpening(seed = 8): StoneDrawing {
  const tower = new Sheet(seed);
  let random = tower.random;
  const rough = new Drift(random, 0.55);
  // Its crown has crumbled, most on the left
  const top = (angle: number) =>
    TALL -
    0.62 * ease(-0.35, -1.2, angle) -
    0.2 * Math.abs(rough.at(angle * 2.2)) -
    0.1 * Math.abs(rough.at(angle * 9 + 40));

  const { zs, left, right, level } = silhouette();
  const heightAt = (y: number) => between(-y, level, zs);
  const crown: [number, number][] = [];
  for (let i = 0; i < 400; i++) {
    const angle = FACE - 1.5 + (3 * i) / 399;
    crown.push(onFace(angle, top(angle)));
  }
  const foot: [number, number][] = [];
  for (let i = 0; i < 200; i++) foot.push(onFace(FACE - 1.57 + (3.14 * i) / 199, 0));

  // For every column of the paper where the tower ends, for every row how wide it is
  const low = new Float32Array(RIGHT);
  const high = new Float32Array(RIGHT);
  const footX = foot.map((p) => p[0]);
  const footY = foot.map((p) => p[1]);
  let furthest = -Infinity;
  const crownX = crown.map((p) => (furthest = Math.max(furthest + 1e-6, p[0])));
  const crownY = crown.map((p) => p[1]);
  for (let x = 0; x < RIGHT; x++) {
    low[x] = between(x, footX, footY);
    high[x] = between(x, crownX, crownY);
  }
  const centre = new Float32Array(BOTTOM);
  const half = new Float32Array(BOTTOM);
  for (let y = 0; y < BOTTOM; y++) {
    const z = heightAt(y);
    const l = between(z, zs, left);
    const r = between(z, zs, right);
    centre[y] = (l + r) / 2;
    half[y] = (r - l) / 2;
  }
  const acrossAt = (x: number, y: number) => {
    const j = clamp(Math.floor(y), 0, BOTTOM - 1);
    return (x - centre[j]) / half[j];
  };
  const onTower = (x: number, y: number) => {
    const i = Math.floor(x);
    if (i < 0 || i >= RIGHT || y < 0 || y >= BOTTOM) return false;
    return y < low[i] && y > high[i] && Math.abs(acrossAt(x, y)) < 1;
  };

  // The sun stands on the right, the tree throws its shade on the tower
  const leaf = cloud(21, [[20, 26], [7, 9], 3], [1, 0.55, 0.28]);
  const tone: Field = (x, y) => {
    if (!onTower(x, y)) return 0;
    const u = clamp(acrossAt(x, y), -1, 1);
    const lit = u * 0.72 + Math.sqrt(1 - u * u) * 0.46 + 0.1;
    const a = ((x - MIDDLE + 60) * 0.74 + (y - 420) * 0.67) / 92;
    const bx = (x - MIDDLE - 90) * 0.9;
    const by = (y - 760) * 0.6;
    const band = Math.exp(-a * a) + 0.75 * Math.exp(-(bx * bx + by * by) / (62 * 62));
    return clamp(clamp(0.8 - 0.98 * lit) + 0.44 * ease(0.52, 0.66, leaf(x, y) * 0.52 + band * 0.5));
  };

  // Guide lines
  for (const [z, press] of [
    [0, 0.62],
    [2.4, 0.48],
    [4.8, 0.48],
    [7.2, 0.48],
    [9.5, 0.6],
  ]) {
    const path: number[] = [];
    for (let i = 0; i < 90; i++) path.push(...onFace(FACE - 2 + (6.383 * i) / 89, z));
    tower.line(path, {
      width: 1.4,
      press,
      lead: BLUE,
      wobble: 0.8,
      rise: 0.05,
      fall: 0.08,
      least: 0.4,
      at: 0.02 + 0.008 * z,
      lasts: 0.05,
    });
  }
  tower.guide(MIDDLE, 112, MIDDLE, 980, { press: 0.58, at: 0, lasts: 0.05 });
  for (const edge of [left, right]) {
    const path: number[] = [];
    for (let i = 0; i < zs.length; i += 5) {
      if (zs[i] > -0.35 && zs[i] < 10.95) path.push(edge[i], -level[i]);
    }
    tower.line(path, {
      width: 1.4,
      press: 0.58,
      lead: BLUE,
      wobble: 0.7,
      rise: 0.05,
      fall: 0.3,
      least: 0.35,
      at: 0.04,
      lasts: 0.06,
    });
  }
  tower.guide(60, VIEW.horizon, 1400, VIEW.horizon, { press: 0.44, at: 0.01, lasts: 0.07 });

  // The tower's stones
  const towerStones = new Stones();
  const towerHeights: number[] = [];
  for (let c = 0; c <= Math.floor(TALL / COURSE); c++) {
    const z = c * COURSE;
    const r = radius(z);
    const h = COURSE * random.uniform(0.97, 1.03);
    for (const [from, to] of course(random, 3 * r, 0.19, 0.33)) {
      const a0 = Math.max(FACE - 1.5 + from / r, FACE - 1.5);
      const a1 = Math.min(FACE - 1.5 + to / r, FACE + 1.5);
      if (a1 - a0 <= 0.03 || z + COURSE * 0.6 >= top((a0 + a1) / 2)) continue;
      stone(towerStones, random, a0 * r, a1 * r, z, z + h, 0.9, (along, up) => onFace(along / r, up));
      towerHeights.push(z);
    }
  }
  const towerLaid = towerHeights.map((z) => rise(z) + random.uniform(0, 0.018));
  drawStones(
    tower,
    towerStones,
    (i) => {
      const [x, y] = towerStones.middle(i);
      return clamp(tone(x, y) + random.normal(0, 0.07));
    },
    (i) => towerLaid[i],
    { width: 1.08 },
  );

  const shadeTime = (_x: number, y: number) => rise(heightAt(y)) + 0.035;
  for (const [angle, above, span, most, gap, width] of [
    [-56, 0.15, 0.62, 0.4, 4, 2],
    [-40, 0.42, 0.5, 0.42, 4.2, 2],
    [-68, 0.66, 0.4, 0.46, 4.2, 2.1],
  ]) {
    tower.shade(tone, {
      angle,
      above,
      span,
      most,
      gap,
      width,
      box: [MIDDLE - 215, 200, MIDDLE + 215, 940],
      when: shadeTime,
    });
  }
  for (const [edge, side, press] of [
    [left, -1.45, 0.78],
    [right, 1.45, 0.36],
  ] as const) {
    const end = top(FACE + side);
    const path: number[] = [];
    for (let i = 0; i < 72; i++) {
      const z = (end * i) / 71;
      path.push(between(z, zs, edge) + random.normal(0, 0.5), -between(z, zs, level));
    }
    for (let i = 0; i < 68; i += 11) {
      tower.line(path.slice(2 * i, 2 * (i + 13)), {
        width: 1.5,
        press: press * random.uniform(0.8, 1.1),
        wobble: 0.4,
        rise: 0.1,
        fall: 0.2,
        at: rise((end * i) / 71) + 0.02,
        lasts: 0.02,
      });
    }
  }
  for (let i = 0; i < 380; i += 9) {
    // Broken stones and grass on its crown
    const [x, y] = crown[i];
    if (random.next() < 0.62) {
      tower.line(
        [
          x - 4,
          y + random.normal(0, 1),
          x + random.uniform(3, 9),
          y + random.normal(-1, 1.5),
          x + random.uniform(8, 12),
          y + random.uniform(2, 6),
        ],
        { width: 1.2, press: 0.5, wobble: 0.4, at: 0.72, lasts: 0.006 },
      );
    }
    if (random.next() < 0.42) grass(tower, x, y, { tall: [4, 13], when: 0.74, blades: [2, 5] });
  }

  // The great wall behind it
  const wall = new Sheet(seed + 1);
  random = wall.random;
  const path = new GroundPath([
    [15.6, 22.2],
    [12.9, 23.4],
    [10.2, 24.2],
    [7.9, 25.1],
    [5.5, 26.6],
    [3, 29.6],
    [0.5, 34.5],
    [-2.4, 42],
    [-5.6, 51],
  ]);
  const long = path.length;
  const waves = new Drift(random, 1.1);
  const bumps = new Drift(random, 0.33);
  // Towards its far end it has come down in steps
  const steps = [long * 0.565];
  const drops = [0];
  for (let i = 0; i < 14; i++) {
    steps.push(steps[i] + random.uniform(0.9, 2.3));
    drops.push(drops[i] + random.uniform(0.45, 1.15));
  }
  const early = steps.map((s) => s - 0.12);
  const crest = (q: number) => {
    let step = -1;
    while (step < 14 && steps[step + 1] < q) step += 1;
    const slope = q < early[0] ? 0 : between(q, early, drops);
    const fall = Math.max(0.5, 9.15 - slope * 0.5 - drops[clamp(step, 0, 14)] * 0.5);
    return fall + (0.1 + 0.16 * ease(0.54, 0.6, q / long)) * waves.at(q) + 0.1 * bumps.at(q);
  };
  const place = (q: number, z: number): [number, number] => {
    const [x, away] = path.at(q);
    const [ox, oy] = path.out(q);
    return VIEW.at(x - ox * z * 0.03, away - oy * z * 0.03, z);
  };

  const lineAt = (up: (q: number) => number) => {
    const points: [number, number][] = [];
    for (let i = 0; i < 500; i++) {
      const q = (long * i) / 499;
      points.push(place(q, up(q)));
    }
    points.sort((a, b) => a[0] - b[0]);
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    const line = new Float32Array(RIGHT);
    for (let x = 0; x < RIGHT; x++) line[x] = between(x, xs, ys);
    return { line, from: xs[0] };
  };
  const crestLine = lineAt(crest);
  const groundLine = lineAt(() => 0);
  const stain = cloud(33, [
    [46, 7],
    [90, 16],
  ]);
  const wallTone: Field = (x, y) => {
    const i = Math.floor(x);
    if (i < 0 || i >= RIGHT || x <= crestLine.from) return 0;
    if (y <= crestLine.line[i] || y >= groundLine.line[i]) return 0;
    const under = Math.exp(-(((x - 1300) / 190) ** 2 + ((y - 470) / 150) ** 2));
    const near = x > MIDDLE ? Math.exp(-Math.max(0, x - 1190) / 120) : 0;
    return clamp(
      0.05 +
        0.34 * ease(0.6, 0.92, stain(x, y)) +
        0.5 * under * ease(0.35, 0.6, leaf(x, y)) +
        0.22 * under +
        0.16 * near +
        0.1 * ease(760, 600, x),
    );
  };

  const wallStones = new Stones();
  const wallHeights: number[] = [];
  for (let c = 0; c < 80; c++) {
    const z = c * 0.136;
    for (const [from, to] of course(random, long, 0.22, 0.42)) {
      const q0 = Math.max(from, 0);
      const q1 = Math.min(to, long);
      const q = (q0 + q1) / 2;
      if (q1 - q0 <= 0.08 || z + 0.09 >= crest(q)) continue;
      const [x, y] = place(q, z + 0.068);
      if (x <= 2 || x >= RIGHT - 2 || y >= BOTTOM - 2 || onTower(x, y)) continue;
      stone(wallStones, random, q0, q1, z, z + 0.136, 1.15, place);
      wallHeights.push(z);
    }
  }
  const wallLaid = wallHeights.map((z) => 0.2 + (0.52 * z) / 9.2 + random.uniform(0, 0.02));
  drawStones(
    wall,
    wallStones,
    (i) => {
      const [x, y] = wallStones.middle(i);
      return clamp(wallTone(x, y) + random.normal(0, 0.06));
    },
    (i) => wallLaid[i],
    {
      ink: (i) => 0.62 + 0.3 * clamp((wallStones.middle(i)[0] - 520) / 420, 0.25, 1),
      width: 0.92,
      detail: 0.7,
      joint: 0.26,
    },
  );
  for (const [angle, above, most, gap] of [
    [-56, 0.16, 0.34, 4.4],
    [-38, 0.4, 0.36, 4.6],
  ]) {
    wall.shade(wallTone, {
      angle,
      above,
      span: 0.6,
      most,
      gap,
      width: 1.9,
      box: [520, 330, RIGHT, 930],
      when: (_x, y) => 0.56 + (0.1 * (900 - y)) / 500,
    });
  }
  wall.hide(onTower);
  for (const [z, press] of [
    [0, 0.46],
    [9.15, 0.5],
  ]) {
    // Its guide lines run on towards the left
    const line: number[] = [];
    for (let i = 0; i < 40; i++) line.push(...place(long * (0.3 + (0.7 * i) / 39), z));
    if (z > 1) {
      line.length -= 18;
    } else {
      const n = line.length;
      line.push(line[n - 2] + (line[n - 2] - line[n - 12]) * 6, line[n - 1] + (line[n - 1] - line[n - 11]) * 6);
    }
    wall.line(line, {
      width: 1.4,
      press,
      lead: BLUE,
      wobble: 0.6,
      rise: 0.05,
      fall: 0.3,
      least: 0.3,
      at: 0.03,
      lasts: 0.07,
    });
  }

  // The tree
  const tree = new Sheet(seed + 2);
  random = tree.random;
  const solid = new Mask(400, 900, 1200, 100);
  LIMBS.forEach(([points, widths], limb) => {
    const at = points.map((_, i) => i);
    const curveX = spline(at, points.map((p) => p[0]));
    const curveY = spline(at, points.map((p) => p[1]));
    const n = 90;
    const xs: number[] = [];
    const ys: number[] = [];
    const wide: number[] = [];
    const knots = Array.from({ length: 50 }, () => random.normal(0, 0.9));
    const places = knots.map((_, i) => i);
    for (let i = 0; i < n; i++) {
      const k = ((points.length - 1) * i) / (n - 1);
      xs.push(curveX(k));
      ys.push(curveY(k));
      wide.push(between(k, at, widths) + between(k * 7, places, knots));
      solid.disc(xs[i], ys[i], wide[i]);
    }
    const side = (i: number, f: number): [number, number] => {
      const a = Math.max(0, i - 1);
      const b = Math.min(n - 1, i + 1);
      const gx = xs[b] - xs[a];
      const gy = ys[b] - ys[a];
      const g = Math.hypot(gx, gy) || 1;
      return [xs[i] - (gy / g) * f * wide[i], ys[i] + (gx / g) * f * wide[i]];
    };
    const along = (from: number, to: number, f: number) => {
      const line: number[] = [];
      for (let i = from; i < Math.min(n, to); i++) line.push(...side(i, f));
      return line;
    };
    for (const f of [1, -1]) {
      for (let i = 0; i < 86; i += 14) {
        tree.line(along(i, i + 17, f), {
          width: 1.4,
          press: 0.66 * random.uniform(0.7, 1.1),
          wobble: 0.6,
          rise: 0.1,
          fall: 0.2,
          at: 0.13 + 0.02 * limb + 0.0004 * i,
          lasts: 0.01,
        });
      }
    }
    for (let i = 0; i < 84; i += 2) {
      // Bark
      for (let k = Math.floor(Math.max(1, wide[i] / 3.2)); k > 0; k--) {
        const f = random.uniform(-0.92, 0.92);
        const shaded = side(i, f)[0] < xs[i];
        tree.line(along(i, i + random.integer(5, 14), f), {
          width: 1.5,
          press: (shaded ? 0.52 : 0.24) * random.uniform(0.6, 1.2),
          wobble: 0.8,
          rise: 0.15,
          fall: 0.35,
          at: 0.15 + 0.02 * limb + 0.0004 * i,
          lasts: 0.006,
        });
      }
    }
  });
  const clumps = CROWN.map(([x, y, r]) => ({
    clump: [x + random.normal(0, 4), y + random.normal(0, 4), r] as Clump,
    order: y * 0.5 + random.normal(0, 26),
  }))
    .sort((a, b) => a.order - b.order)
    .map((c) => c.clump);
  const inFront = clumps.slice(Math.floor(clumps.length * 0.3));
  const ragged = cloud(77, [6, 2.5]);
  tree.hide((x, y) => {
    if (y >= 425) return false;
    let front = 0;
    for (const [cx, cy, r] of inFront) front = Math.max(front, 1 - Math.hypot(x - cx, (y - cy) / 0.86) / r);
    return front + 0.5 * (ragged(x, y) - 0.5) > 0.2;
  });
  const crownTone = leaves(tree, clumps, {
    light: [0.78, -0.62],
    when: outward(random, LIMBS.flatMap(([points]) => points.slice(-2)), 0.78, 0.16),
  });
  tree.hide(onTower);
  wall.hide((x, y) => solid.has(x, y));
  // The wall is drawn lightly where leaves will hide it
  wall.sift((x, y, lead) => lead !== GREY || crownTone(x, y) <= 0.05);

  // The ground
  const ground = new Sheet(seed + 3);
  random = ground.random;
  const floor = (x: number) => {
    const i = clamp(Math.floor(x), 0, RIGHT - 1);
    return (x > 848 && x < 1256 ? low[i] : groundLine.line[i]) + random.exponential(9) + 2;
  };
  const blades = { tall: [7, 20] as const, when: () => 0.9 + 0.05 * random.next() };
  meadow(ground, 560, 860, 46, floor, blades);
  meadow(ground, 1240, 1440, 40, floor, blades);
  meadow(ground, 1440, 1700, 34, floor, blades);
  meadow(ground, 840, 1280, 40, floor, blades);
  for (const [x, y, w] of [
    [622, 866, 27],
    [652, 874, 38],
    [690, 880, 20],
    [606, 874, 14],
    [1284, 926, 32],
    [1320, 936, 18],
    [806, 932, 24],
  ]) {
    rock(ground, x, y, w, 0.88 + 0.04 * random.next());
  }
  ground.shade(
    (x, y) => {
      const i = Math.floor(x);
      if (x <= 730 || x >= 1046) return 0;
      const under = y - low[i];
      if (under <= -2 || under >= 30) return 0;
      return clamp(1.1 - under / 26 - Math.max(0, 890 - x) / 150);
    },
    {
      angle: -6,
      gap: 3.4,
      above: 0.1,
      span: 0.7,
      most: 0.5,
      width: 2,
      box: [720, 855, 1056, 940],
      when: 0.92,
      bow: 0.6,
    },
  );
  for (let i = 0; i < 16; i++) {
    const x = random.uniform(700, 1420);
    const y = 936 + random.normal(0, 13);
    ground.line([x, y, x + random.uniform(20, 70), y + random.normal(0, 2)], {
      width: 1.1,
      press: 0.26,
      wobble: 0.9,
      at: 0.95,
      lasts: 0.01,
    });
  }
  aloe(ground, 582, 852, 136, 0.9, -0.4);
  aloe(ground, 541, 848, 98, 0.92, 0.5, 0.9);

  // The year goes through the great wall first, course by course, and ends in the tower
  const order: { index: number; from: "wall" | "tower"; key: number }[] = [];
  wallHeights.forEach((z, index) =>
    order.push({ index, from: "wall", key: z * 1e4 - wallStones.middle(index)[0] - 1e6 }),
  );
  towerHeights.forEach((z, index) =>
    order.push({ index, from: "tower", key: z * 1e4 + towerStones.middle(index)[0] }),
  );
  order.sort((a, b) => a.key - b.key);
  const stones = new Stones();
  for (const { index, from } of order) {
    const source = from === "wall" ? wallStones : towerStones;
    const at = stones.next();
    stones.rims.set(source.rim(index), at);
  }

  const sheet = new Sheet(1);
  for (const part of [wall, tower, tree, ground]) sheet.join(part);
  return { sheet, stones };
}

/** The trunk and four branches: points from the ground up, and how wide they are there. */
const LIMBS: readonly (readonly [readonly (readonly [number, number])[], readonly number[]])[] = [
  [
    [
      [1356, 886],
      [1351, 800],
      [1364, 700],
      [1352, 596],
      [1362, 500],
      [1347, 415],
      [1330, 345],
    ],
    [31, 18, 15.5, 14.5, 13, 10, 6],
  ],
  [
    [
      [1357, 565],
      [1392, 484],
      [1428, 428],
      [1476, 392],
    ],
    [9, 7.5, 5.5, 4],
  ],
  [
    [
      [1360, 512],
      [1322, 446],
      [1276, 402],
      [1240, 340],
    ],
    [8, 6, 4, 1.6],
  ],
  [
    [
      [1344, 402],
      [1364, 330],
      [1396, 262],
      [1416, 196],
    ],
    [7, 5.5, 3.6, 1.4],
  ],
  [
    [
      [1336, 372],
      [1302, 300],
      [1284, 226],
    ],
    [6, 3.6, 1.4],
  ],
];

const CROWN: readonly Clump[] = [
  [1238, 332, 44],
  [1204, 350, 30],
  [1272, 300, 50],
  [1256, 246, 42],
  [1306, 224, 52],
  [1342, 182, 48],
  [1392, 166, 52],
  [1440, 190, 50],
  [1462, 240, 54],
  [1420, 250, 56],
  [1360, 262, 56],
  [1312, 332, 46],
  [1452, 318, 52],
  [1396, 332, 48],
  [1470, 388, 46],
  [1428, 396, 36],
  [1350, 350, 36],
  [1276, 374, 28],
  [1218, 290, 26],
  [1290, 176, 30],
  [1354, 136, 32],
  [1420, 130, 30],
];
