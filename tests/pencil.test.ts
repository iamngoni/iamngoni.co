//
//  iamngoni.dev
//  pencil.test.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The pencil: chance that repeats, shapes, how much room a drawing takes, and every part that can be drawn. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { FIRST_STONES, LAST_STONES } from "../app/lib/wall";
import { between, clamp, ease } from "../app/pencil/field";
import { buffersOf, make, prepare, type Job, type Parts } from "../app/pencil/makers/index";
import { makeClosing } from "../app/pencil/makers/closing";
import { makeOpening } from "../app/pencil/makers/opening";
import { laidAt, layRuin, type RuinPlan } from "../app/pencil/makers/ruin";
import { gaps, layStairs, steppedAt, type StairsPlan, type Step } from "../app/pencil/makers/stairs";
import { monthAngle, planPoint, RINGS, wallAt, type PlanShape } from "../app/pencil/enclosure";
import { builtAt, doneAt, fitPoem, layPoem, lineDoneAt, radiusAt, risenAt } from "../app/pencil/measure";
import { Random } from "../app/pencil/random";
import { both, box, either, holds, outline, without } from "../app/pencil/shape";
import { POINT_BYTES } from "../app/pencil/strokes";
import { fc } from "./pinned";

const real = (min: number, max: number) => fc.double({ min, max, noNaN: true });

test("the same seed always gives the same numbers", async () => {
  await fc.assert(
    fc.property(fc.nat(), fc.integer({ min: -50, max: 50 }), fc.integer({ min: 1, max: 60 }), (seed, from, span) => {
      const [a, b] = [new Random(seed), new Random(seed)];
      for (let i = 0; i < 20; i++) {
        const n = a.integer(from, from + span);
        assert.equal(n, b.integer(from, from + span));
        assert.ok(Number.isInteger(n) && n >= from && n < from + span);
        const u = a.uniform(from, from + span);
        assert.ok(u === b.uniform(from, from + span) && u >= from && u < from + span);
        assert.ok(a.normal() === b.normal());
      }
    }),
  );
});

test("a curve goes through its points and stays between them", async () => {
  await fc.assert(
    fc.property(fc.array(fc.tuple(fc.integer({ min: 1, max: 50 }), real(-9, 9)), { minLength: 2, maxLength: 12 }), real(-10, 700), (steps, x) => {
      let at = 0;
      const xs = steps.map(([step]) => (at += step));
      const ys = steps.map(([, y]) => y);
      xs.forEach((own, i) => assert.ok(between(own, xs, ys) === ys[i]));
      const y = between(x, xs, ys);
      assert.ok(y >= Math.min(...ys) - 1e-9 && y <= Math.max(...ys) + 1e-9);
    }),
  );
  assert.equal(ease(0, 10, -5), 0);
  assert.equal(ease(0, 10, 5), 0.5);
  assert.equal(ease(0, 10, 50), 1);
  assert.equal(clamp(3, 0, 2), 2);
});

test("a point lies in shapes that are put together as in their parts", async () => {
  const own = fc.tuple(real(0, 50), real(0, 50), real(1, 50), real(1, 50)).map(([x, y, w, h]) => box(x, y, x + w, y + h));
  await fc.assert(
    fc.property(own, own, real(-5, 105), real(-5, 105), (a, b, x, y) => {
      const [inA, inB] = [holds(a, x, y), holds(b, x, y)];
      assert.equal(holds(both(a, b), x, y), inA && inB);
      assert.equal(holds(either(a, b), x, y), inA || inB);
      assert.equal(holds(without(a, b), x, y), inA && !inB);
    }),
  );
  const ring = outline([0, 0, 9, 0, 9, 9, 0, 9], [3, 3, 6, 3, 6, 6, 3, 6]);
  assert.ok(holds(ring, 1, 1) && !holds(ring, 4, 4));
});

const lengths = fc.array(fc.integer({ min: 1, max: 90 }), { minLength: 2, maxLength: 300 });

test("a poem has one stone for every line, from the ground up, and none lies on another", async () => {
  await fc.assert(
    fc.property(lengths, fc.option(real(200, 500), { nil: undefined }), (own, wide) => {
      const { stones, width, height } = layPoem(own, { long: 40, high: 20, wide });
      assert.equal(stones.length, own.length);
      if (wide) assert.ok(Math.abs(width - wide) < 1e-6);
      stones.forEach(([x0, y0, x1, y1], i) => {
        assert.ok(x1 > x0 && y1 > y0 && y1 <= height + 1e-9);
        const before = stones[i - 1];
        if (before) assert.ok(before[3] === y1 ? before[2] <= x0 : before[3] > y1);
      });
    }),
    { numRuns: 120 },
  );
});

test("a long poem gets smaller stones until its wall fits", async () => {
  await fc.assert(
    fc.property(lengths, real(150, 500), (own, most) => {
      const wall = fitPoem(own, { long: 66, high: 34, chars: 30, wide: 430 }, most);
      assert.ok(wall.height <= most);
      assert.equal(wall.stones.length, own.length);
    }),
    { numRuns: 80 },
  );
});

test("a drawing that grows never shrinks", async () => {
  await fc.assert(
    fc.property(fc.integer({ min: 4, max: 120 }), fc.nat(119), (courses, course) => {
      const plan = { x: 0, ground: 0, high: 400, base: 80, courses, marks: [] };
      const at = Math.min(course, courses - 1);
      assert.ok(doneAt(at, courses) < doneAt(at + 1, courses) && doneAt(courses, courses) === 1);
      assert.ok(lineDoneAt(at, courses) > 0 && lineDoneAt(at, courses) <= 1);
      const z = (400 * at) / courses;
      assert.ok(radiusAt(plan, z) >= radiusAt(plan, z + 400 / courses));
      assert.ok(risenAt(plan, z) <= doneAt(at + 1, courses));
    }),
  );
});

test("what is built by scrolling grows as the page goes on, from nothing to all of it", async () => {
  await fc.assert(
    fc.property(real(0.3, 1.2), real(0.05, 0.9), real(-1, 2), real(0, 1), (begins, less, down, further) => {
      const range = [begins, begins - less] as const;
      const now = builtAt(down, range);
      assert.ok(now >= 0 && now <= 1);
      assert.ok(builtAt(down - further, range) >= now);
      assert.equal(builtAt(begins + further, range), 0);
      assert.equal(builtAt(begins - less - further - 1e-9, range), 1);
    }),
  );
});

test("a ruin has no stone in the bands, none past its ends, and grows from its foot and its own side", async () => {
  const plan = fc.record({
    long: fc.integer({ min: 320, max: 1500 }),
    course: fc.integer({ min: 9, max: 16 }),
    high: fc.integer({ min: 20, max: 90 }),
    short: fc.integer({ min: 0, max: 150 }),
    way: fc.constantFrom(1 as const, -1 as const),
    two: fc.boolean(),
  });
  await fc.assert(
    fc.property(plan, fc.nat(999), real(0, 1), real(0, 1), ({ long, course, high, short, way, two }, seed, along, up) => {
      const [low, foot] = [3 * course, 3 * course + high];
      const bands = (two ? [[20, long * 0.4], [long * 0.5, long - 180]] : [[20, long - 180]])
        .filter(([a, b]) => b - a > 20)
        .map(([a, b]) => [a, low, b, foot] as const);
      const ruin: RuinPlan = { paper: [0, long], from: -40, to: long - 10, fallen: [0, short], course, ground: foot + 5 * course, bands, way };
      const stones = layRuin(new Random(seed), ruin);
      assert.ok(stones.count > 0);
      for (let i = 0; i < stones.count; i++) {
        const [x, y] = stones.middle(i);
        assert.ok(x > -40 - course && x < long + 3 * course && y > 0 && y < ruin.ground);
        assert.ok(!bands.some(([a, top, b, end]) => x > a && x < b && y > top && y < end), `a stone at ${x}, ${y}`);
      }
      const [x, y] = [long * along, ruin.ground * up];
      const when = laidAt(ruin, x, y);
      assert.ok(when > 0 && when < 0.86);
      assert.ok(laidAt(ruin, x + 5 * way, y) >= when && laidAt(ruin, x, y - 5) >= when);
    }),
  );
});

const boxesInRow = fc.array(fc.tuple(real(0, 480), real(4, 120)), { maxLength: 6 }).map((all) => all.map(([x, wide]) => [x, 0, x + wide, 20] as const));

test("what is left of a row lies between its stones and fills it with them", async () => {
  await fc.assert(
    fc.property(boxesInRow, real(0, 500), (boxes, x) => {
      const free = gaps(0, 500, boxes, 10);
      free.forEach(([a, b], i) => assert.ok(b - a > 3 && a >= 0 && b <= 500 && (i === 0 || a >= free[i - 1][1])));
      const taken = boxes.some(([a, , b]) => x > a && x < b);
      const inGap = free.some(([a, b]) => x > a && x < b);
      assert.ok(!(taken && inGap), "a small stone would lie on a big one");
      // Only what is too narrow for a stone may stay empty
      if (!taken && !inGap) assert.ok(boxes.some(([a, , b]) => Math.abs(a - x) <= 3 || Math.abs(b - x) <= 3) || x <= 3 || x >= 497);
      assert.deepEqual(gaps(0, 500, boxes, 30), [[0, 500]]);
    }),
  );
});

test("stairs have stones under every step, none in the air or on a named one, and are drawn on the way down", async () => {
  const plan = fc.record({
    wide: fc.array(fc.integer({ min: 100, max: 260 }), { minLength: 1, maxLength: 7 }),
    course: fc.integer({ min: 10, max: 17 }),
    rise: fc.integer({ min: 3, max: 7 }),
    foot: fc.integer({ min: 8, max: 14 }),
  });
  await fc.assert(
    fc.property(plan, fc.nat(999), real(0, 1), real(0, 1), ({ wide, course, rise, foot }, seed, along, down) => {
      let at = 0;
      const own = wide.map((w, i): Step => [i ? at : -40, (at += w), i * rise * course]);
      const ground = ((wide.length - 1) * rise + foot) * course;
      const named = own.map(([x0, , y], i) => [(i ? x0 : 0) + 12, y, (i ? x0 : 0) + 80, y + 4 * course] as const);
      const stairs: StairsPlan = { paper: [0, at], steps: own, ground, course, named, deep: [18, -11] };
      const stones = layStairs(new Random(seed), stairs);
      const under = own.map(() => 0);
      for (let i = 0; i < stones.count; i++) {
        const [x, y] = stones.middle(i);
        const step = own.findIndex(([a, b]) => x >= a - course && x < b);
        assert.ok(step >= 0 && y < ground, "every stone belongs to a step");
        assert.ok(y > own[step][2] - 1 || y > (own[step + 1]?.[2] ?? 0) - 1, "none lies in the air");
        assert.ok(!named.some(([a, b, c, d]) => x > a + 1 && x < c - 1 && y > b + 1 && y < d - 1), `one lies on a name at ${x}, ${y}`);
        under[step] += 1;
      }
      assert.ok(under.every((count) => count > 3));
      const [x, y] = [at * along, ground * down];
      const when = steppedAt(stairs, x, y);
      assert.ok(when > 0 && when < 0.9 && steppedAt(stairs, x + 5, y) >= when && steppedAt(stairs, x, y + 5) >= when);
    }),
  );
});

test("the plan finds the wall under a point again", async () => {
  const plan: PlanShape = { x: 300, y: 280, size: 250, months: 76 };
  await fc.assert(
    fc.property(fc.integer({ min: 0, max: 60 }), fc.integer({ min: 3, max: 16 }), fc.nat(2), real(0.1, 0.9), (from, long, ring, share) => {
      const walls = [{ from, to: from + long, ring }];
      const [face, thick] = RINGS[ring];
      const [x, y] = planPoint(plan, monthAngle(plan, from + long * share), face - thick / 2);
      assert.equal(wallAt(plan, walls, x, y), 0);
      const [far, away] = planPoint(plan, monthAngle(plan, from + long * share), 1.4);
      assert.equal(wallAt(plan, walls, far, away), -1);
    }),
  );
});

test("the first wall has as many stones as the page says", () => {
  assert.equal(makeOpening().stones.count, FIRST_STONES);
});

test("the last wall lays exactly the stones that are left, and they never move", () => {
  const [some, more] = [makeClosing(2500).stones, makeClosing(6200).stones];
  assert.equal(some.count, 2500);
  assert.equal(more.count, 6200);
  for (let i = 0; i < some.count; i += 97) assert.deepEqual([...some.middle(i)], [...more.middle(i)]);
});

test("the last wall has room for as many as the page counts on, and all of them can be seen", () => {
  const { stones } = makeClosing(LAST_STONES);
  assert.equal(stones.count, LAST_STONES);
  for (let i = 0; i < stones.count; i++) assert.ok(stones.middle(i)[0] < 1440);
});

/** Reads the files of the site from the disk, as the browser gets them over the network. */
const files = new URL("../app/pencil/", import.meta.url);
globalThis.fetch = async (address) => new Response(readFileSync(new URL(String(address), files)));

const app = `apps/${readdirSync(new URL("apps/", files)).filter((name) => name.endsWith(".json"))[0]}`;
const plan: PlanShape = { x: 200, y: 200, size: 160, months: 76 };
const poem = { lengths: [12, 30, 22, 41, 8, 17, 26], long: 40, high: 20 };
const tower = { x: 100, ground: 380, high: 340, base: 80, courses: 22, marks: [4, 9, 15] };
const path = { width: 300, ground: 40, marks: [0.2, 0.6] };
const door = { x: 0, ground: 400, width: 300, height: 380, gap: [100, 200] as const, course: 18 };
const wall = { from: 5, to: 30, ring: 0 };

/** One example of every part. A part without one does not compile. */
const EXAMPLES: { [K in keyof Parts]: Parts[K] } = {
  letters: { size: 60, rows: [{ baseline: 60, letters: [{ char: "R", x: 0, width: 40 }] }], look: "dark", past: [9, 9] },
  scene: { name: "closing", laid: 900, scale: 0.4, x: 0, y: 0 },
  day: { name: "opening", scale: 0.4, x: 0, y: 0, from: 10, to: 40 },
  slab: { tone: 0.3 },
  trace: {},
  pick: { words: [30, 20, 90, 40] },
  loop: {},
  leads: { lines: [[0, 10, 300, 10]] },
  ground: { y: 100, grass: 4 },
  foot: { laid: 0.5 },
  chevrons: { weeks: Array.from({ length: 52 }, (_, i) => (i * 7) % 40), ground: 80 },
  week: { x: 20, width: 16, high: 40, ground: 80 },
  bird: { index: 2, x: 100, ground: 380 },
  perched: { index: 4, x: 100, ground: 380 },
  pillar: { index: 6, x: 100, ground: 380 },
  feather: { x: 50, y: 50, long: 80, turn: 1 },
  living: { frame: "glide0", size: 84 },
  eagle: { x: 200, y: 200, size: 120 },
  plan: { shape: plan, walls: [wall, { from: 20, to: 76, ring: 1 }], years: [4, 16, 28] },
  faces: { shape: plan, walls: [wall], high: 60 },
  wall: { shape: plan, wall },
  passage: { scale: 0.8, x: 0, y: 0 },
  corridor: {},
  portrait: { file: "portrait.json", scale: 0.5, x: 0, y: 0 },
  tower: { plan: tower, fine: 1.6 },
  towerRest: { plan: tower, laid: 9 },
  poemWall: poem,
  poemStones: poem,
  poemRest: { ...poem, read: 3 },
  poemLine: { ...poem, line: 3 },
  path: { ...path, x: 0 },
  pathRest: { ...path, x: 0, read: 0.4 },
  night: { x: 200, y: 80, radius: 30, width: 260, height: 180 },
  aloes: { plants: [{ x: 100, y: 300, high: 110 }] },
  doorway: door,
  closed: door,
  through: door,
  breach: { from: 0, to: 400, ground: 300, height: 220, gap: [130, 270], course: 16, fallen: 9, scale: 0.8 },
  stairs: {
    paper: [0, 400],
    steps: [[-40, 180, 60], [180, 400, 135]],
    ground: 330,
    course: 15,
    named: [[20, 60, 120, 120], [190, 135, 300, 195]],
    niche: [40, 210, 170, 330],
    shelf: 290,
    deep: [18, -11],
  },
  machine: { machine: "mini", scale: 0.5, x: 60, ground: 60 },
  ruin: { paper: [0, 400], from: -20, to: 380, fallen: [0, 40], course: 11, ground: 130, bands: [[20, 30, 320, 70]], way: 1 },
  laptop: { screen: [40, 30, 360, 230] },
  handset: { screen: [40, 30, 200, 376] },
  app: { file: app, screen: [40, 30, 200, 376] },
  window: { frame: [10, 10, 390, 250] },
  baobab: { counts: [2, 5, 1, 7], turns: [3, 1, 14, 0, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], fruits: [2, 9], scale: 0.57 },
  branches: { counts: [2, 5, 1, 7], chosen: [0, 6], scale: 0.57 },
  drawn: { file: "zimbabwe/lily.json", sheet: "stem", scale: 0.9, x: 140, y: 140 },
};

for (const [part, options] of Object.entries(EXAMPLES)) {
  test(`${part} is drawn the same way twice, on the paper and in the given time`, async () => {
    const job = { part, options, width: 400, height: 400, seed: 11 } as Job;
    await prepare(job);
    const { strokes, unable } = make(job);
    const { points, pointCount, first, starts, reach, boxes } = strokes;
    assert.ok(!unable);
    assert.ok(pointCount > 0, "nothing was drawn");
    assert.equal(points.byteLength >= pointCount * POINT_BYTES, true);
    assert.equal(first[starts.length], pointCount);
    assert.deepEqual(Buffer.from(make(job).strokes.points), Buffer.from(points));
    const view = new Float32Array(points, 0, pointCount * 4);
    for (let i = 0; i < pointCount; i++) {
      const [x, y, time] = view.subarray(4 * i, 4 * i + 3);
      assert.ok(Number.isFinite(x) && Number.isFinite(y), `point ${i} is nowhere`);
      assert.ok(time >= 0 && time <= 1.0001, `point ${i} is drawn at ${time}`);
    }
    for (let i = 1; i < starts.length; i++) assert.ok(starts[i] >= starts[i - 1] && reach[i] >= reach[i - 1]);
    assert.equal(boxes.length, 4 * starts.length);
    assert.equal(new Set(buffersOf(make(job))).size, buffersOf(make(job)).length);
  });
}

test("a letter that the pencil does not know is left to the page", () => {
  const rows = [{ baseline: 40, letters: [{ char: "漢", x: 0, width: 40 }] }];
  assert.equal(make({ part: "letters", options: { size: 40, rows, look: "plain", past: [9, 9] }, width: 60, height: 60, seed: 1 }).unable, true);
});

const portrait = (file: string) =>
  prepare({ part: "portrait", options: { file, scale: 1, x: 0, y: 0 }, width: 9, height: 9, seed: 1 });

/** Lets everything happen that is due, a few pauses long. */
async function wait(timers: { tick: (ms: number) => void }) {
  for (let i = 0; i < 6; i++) {
    await new Promise((done) => setImmediate(done));
    timers.tick(5000);
  }
}

test("a file is asked for again when the connection breaks, and then kept", async ({ mock }) => {
  mock.timers.enable({ apis: ["setTimeout"] });
  let asked = 0;
  globalThis.fetch = async () => {
    asked += 1;
    if (asked < 3) throw new TypeError("Failed to fetch");
    return new Response("{}");
  };
  const reading = portrait("late.json");
  await wait(mock.timers);
  await reading;
  assert.equal(asked, 3);
  await portrait("late.json");
  assert.equal(asked, 3);
});

test("a file that is not there is told, not drawn", async ({ mock }) => {
  mock.timers.enable({ apis: ["setTimeout"] });
  globalThis.fetch = async () => new Response("", { status: 404 });
  const told = assert.rejects(portrait("nobody.json"), /nobody\.json answered 404/);
  await wait(mock.timers);
  await told;
});
