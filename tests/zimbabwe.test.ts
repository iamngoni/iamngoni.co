//
//  iamngoni.dev
//  zimbabwe.test.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The other places of Zimbabwe: that their files are whole, and that everything in them moves the way it should. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { birdAt, BEATS as WINGS, flown } from "../app/lib/flock";
import { bloomAt, heldAt, OPEN, petals, stamens } from "../app/lib/lily";
import { along, BEATS, HEIGHT as MAP_HIGH, spots, WIDTH as MAP_WIDE } from "../app/lib/map";
import { ringsAfter, GONE } from "../app/lib/rings";
import { carries, Pile, rocks, wantedAt } from "../app/lib/rocks";
import { aboutOf, allDrawings, drawingsOf, NARROW, poseOf, WIDE } from "../app/lib/runners";
import { steps } from "../app/lib/steps";
import { asideFor, onRail, puffs, restIn, trainAt, UNITS } from "../app/lib/train";
import { clamp } from "../app/pencil/field";
import { coverOf, sheetOf, unpack, type DrawnFile } from "../app/pencil/makers/drawn";
import country from "../app/pencil/zimbabwe/map-places.json";
import { fc } from "./pinned";

const real = (min: number, max: number) => fc.double({ min, max, noNaN: true });
const near = (a: number, b: number, by: number, what = "it") => assert.ok(Math.abs(a - b) <= by, `${what} is ${a} and not ${b}`);

const folder = new URL("../app/pencil/zimbabwe/", import.meta.url);
const read = (name: string): DrawnFile => JSON.parse(readFileSync(new URL(name, folder), "utf8"));
const names = readdirSync(folder).filter((name) => !name.endsWith("-places.json"));

for (const name of names) {
  test(`${name} can be unpacked: every stroke is on the paper, in time and in one of the two pencils`, () => {
    const file = read(name);
    assert.ok(file.width > 0 && file.height > 0);
    for (const [key, packed] of Object.entries(file.sheets)) {
      const sheet = sheetOf(file, key);
      assert.equal(sheet, sheetOf(file, key), "it is unpacked only once");
      const { points, pointCount, starts, boxes } = sheet.pack();
      assert.equal(starts.length, packed.strokes, key);
      assert.ok(pointCount >= packed.points, key);
      const view = new Float32Array(points, 0, pointCount * 4);
      for (let i = 0; i < pointCount; i++) {
        const [x, y, time] = view.subarray(4 * i, 4 * i + 3);
        assert.ok(Math.abs(x) < 4000 && Math.abs(y) < 4000, `${key}: point ${i} is at ${x}, ${y}`);
        assert.ok(time >= 0 && time <= 1.25, `${key}: point ${i} is drawn at ${time}`);
      }
      for (const rim of coverOf(file, key, { scale: 1, x: 0, y: 0 })) {
        assert.ok(rim.length >= 6 && rim.length % 2 === 0 && rim.every(Number.isFinite), `${key} has an outline that is none`);
      }
      assert.equal(boxes.length, 4 * packed.strokes);
    }
  });
}

test("a sheet can be drawn with the other pencil, and an outline moves with its drawing", async () => {
  const file = read("lily.json");
  const [grey, blue] = [unpack(file.sheets.petal2), unpack(file.sheets.petal2, 1 as never)];
  assert.equal(grey.pack().starts.length, blue.pack().starts.length);
  await fc.assert(
    fc.property(real(0.1, 4), real(-500, 500), real(-500, 500), (scale, x, y) => {
      const [plain] = coverOf(file, "petal2", { scale: 1, x: 0, y: 0 });
      const [moved] = coverOf(file, "petal2", { scale, x, y });
      moved.forEach((v, i) => near(v, plain[i] * scale + (i % 2 ? y : x), 1e-6));
    }),
  );
  assert.throws(() => sheetOf(file, "thorn"), /no sheet "thorn"/);
});

// ---------------------------------------------------------------- the train on the bridge

test("the rails go on without a jump, and a vehicle gets smaller the further away it is", async () => {
  await fc.assert(
    fc.property(real(-300, 300), real(0.01, 3), (metres, step) => {
      const [a, b] = [onRail(metres), onRail(metres + step)];
      assert.ok(b.x > a.x && b.y >= a.y - 0.6 && b.size < a.size && b.size > 0);
      assert.ok(Math.hypot(b.x - a.x, b.y - a.y) < 13 * step);
    }),
  );
});

test("the train goes one way as the page does, every coach behind the one before it", async () => {
  await fc.assert(
    fc.property(real(0, 1), real(0, 1), (a, b) => {
      const [now, later] = [trainAt(Math.min(a, b)), trainAt(Math.max(a, b))];
      assert.ok(later.at <= now.at);
      assert.equal(now.places.length, steps.length + 1);
      now.places.forEach((place, i) => assert.ok(i === 0 || place > now.places[i - 1]));
      assert.ok([0, 1, 2, 3].includes(now.phase));
    }),
  );
});

test("on a phone the names of all six coaches can be read together, also where nothing may move", async () => {
  /** How wide they are in letter sizes, measured in a browser. Bridge.tsx writes them in 14 pixels. */
  const names = [2.4, 2.38, 2.24, 1.42, 2.17, 1.96];
  assert.equal(names.length, steps.length);
  await fc.assert(
    fc.property(fc.integer({ min: 320, max: 899 }), real(0.505, 0.59), (room, share) => {
      const wide = (UNITS * Math.min(room, 560)) / 620;
      for (const at of [share, restIn(room, wide)]) {
        const { places } = trainAt(at);
        const aside = asideFor(places, room, wide);
        names.forEach((name, i) => {
          const middle = (onRail(places[i + 1]).x * wide) / UNITS + aside;
          assert.ok(middle - 7 * name > 0 && middle + 7 * name < room, `coach ${i} is cut at ${room}`);
        });
      }
    }),
  );
});

test("a picture that is wider than its window never leaves a gap, and any other one stays where it is", async () => {
  await fc.assert(
    fc.property(real(0, 1), real(300, 2500), real(300, 2500), (share, room, wide) => {
      const aside = asideFor(trainAt(share).places, room, wide);
      assert.ok(aside <= 0 && aside >= Math.min(0, room - wide));
    }),
  );
});

test("steam stays where it was made, climbs, and there is never more of it than there is room for", async () => {
  await fc.assert(
    fc.property(real(-160, 140), real(0.01, 4), (engine, step) => {
      const [now, later] = [puffs(engine, 10), puffs(engine - step, 10)];
      assert.equal(now.length, 10);
      now.forEach((puff, i) => {
        assert.ok(puff.left >= 0 && puff.left <= 1);
        // The same cloud a moment later, unless a new one has taken its place
        if (puff.left > 0 && later[i].size > puff.size) {
          assert.ok(Math.abs(later[i].x - puff.x) < 6 * step + 1 && later[i].y < puff.y + 1.5);
        }
      });
    }),
  );
});

// ---------------------------------------------------------------- the balancing rocks

test("whatever is done to the rocks, they come to rest where they were drawn", async () => {
  const push = fc.record({ rock: fc.nat(rocks.length - 1), side: fc.constantFrom(1, -1), after: real(0.005, 0.4) });
  await fc.assert(
    fc.property(fc.array(push, { maxLength: 12 }), fc.integer({ min: 0, max: rocks.length }), real(0.004, 0.034), (pushes, first, frame) => {
      const pile = new Pile();
      pile.lay(first);
      for (const { rock, side, after } of pushes) {
        pile.touch(rock, side);
        for (let t = 0; t < after; t += frame) pile.go(frame, rocks.length);
        for (const { x, y, turn, seen } of pile.places) {
          assert.ok([x, y, turn, seen].every(Number.isFinite) && seen >= 0 && seen <= 1);
          assert.ok(Math.abs(turn) < 60, `one is turned by ${turn} degrees`);
        }
      }
      for (let t = 0; t < 12 && !(pile.rests && pile.laid === rocks.length); t += frame) pile.go(frame, rocks.length);
      assert.ok(pile.rests && pile.laid === rocks.length, "the pile does not come to rest");
      pile.places.forEach(({ x, y, turn, seen }, i) => {
        near(x, rocks[i].x, 1e-6);
        near(y, rocks[i].y, 1e-6);
        assert.ok(turn === 0 && seen === 1);
      });
    }),
    { numRuns: 60 },
  );
});

test("no rock lies there before the one it rests on, and more of them do the further the page is", async () => {
  rocks.forEach(({ on }, i) => assert.ok(on < i, `rock ${i} rests on ${on}`));
  assert.ok(rocks.every((_, i) => !carries(i, i)));
  await fc.assert(
    fc.property(real(-2000, 3000), real(0, 400), real(400, 1400), real(200, 1300), (down, step, room, high) => {
      const [now, before] = [wantedAt(down, room, high), wantedAt(down + step, room, high)];
      assert.ok(Number.isInteger(now) && now >= 0 && now <= rocks.length && before <= now);
      assert.equal(wantedAt(-10, room, high), rocks.length);
      assert.equal(wantedAt(1.1 * room, room, high), 0);
    }),
  );
});

test("whoever has the heading of the rocks at the upper edge of the window finds all of them", async () => {
  await fc.assert(
    fc.property(real(400, 1400), real(0.1, 0.95), (room, share) => {
      assert.equal(wantedAt(share * room, room, share * room), rocks.length);
    }),
  );
});

// ---------------------------------------------------------------- the map

test("the bird crosses the map without a jump, from Great Zimbabwe to Victoria Falls, and stays on it", async () => {
  const boxOf = (name: string) => spots.find((spot) => spot.name === name)!.box;
  const [from, to] = [along(0), along(1)];
  for (const [at, name] of [[from, "Great Zimbabwe"], [to, "Victoria Falls"]] as const) {
    const [left, top, right, bottom] = boxOf(name);
    assert.ok(at.x > left - 60 && at.x < right + 60 && at.y > top - 60 && at.y < bottom + 60, `${name} is not at ${at.x}, ${at.y}`);
  }
  const { way } = country;
  let long = 0;
  for (let i = 2; i < way.length; i += 2) long += Math.hypot(way[i] - way[i - 2], way[i + 1] - way[i - 1]);
  await fc.assert(
    fc.property(real(0, 1), real(0, 0.01), (share, step) => {
      const [a, b] = [along(share), along(Math.min(1, share + step))];
      assert.ok(Math.hypot(b.x - a.x, b.y - a.y) <= long * step + 1e-6, `it jumps at ${share}`);
      assert.ok(a.x > 0 && a.x < MAP_WIDE && a.y > 0 && a.y < MAP_HIGH);
      assert.ok(Math.abs(a.head) === 1 && Math.abs(a.tilt) <= 23 && Number.isInteger(a.beat) && a.beat >= 0 && a.beat < BEATS);
    }),
  );
});

test("every place on the map can be pressed, and no two of them lie on each other", () => {
  spots.forEach(({ name, box: [left, top, right, bottom] }, i) => {
    assert.ok(right - left > 120 && bottom - top > 100, `${name} is too small for a finger`);
    for (const other of spots.slice(i + 1)) {
      const [a, b, c, d] = other.box;
      const over = Math.min(right, c) - Math.max(left, a) > 0 && Math.min(bottom, d) - Math.max(top, b) > 0;
      assert.ok(!over, `${name} lies on ${other.name}`);
    }
  });
});

/** The words on the map, in letter sizes, measured in a browser: the name of a place and what it opens. */
const WORDS: Record<string, readonly [number, number]> = {
  "Great Zimbabwe": [7.34, 4.7],
  Matobo: [3.43, 3.09],
  Epworth: [3.73, 5.9],
  Chinhoyi: [3.84, 7.85],
  "Mana Pools": [5.19, 5.42],
  Kariba: [2.91, 7.47],
  Baobabs: [3.89, 2.2],
  "Victoria Falls": [5.67, 4.83],
};
/** What the next test knows of the sizes in the style sheet and in the component. */
const SIZES = {
  "../app/global.css": ["--map: calc(min(100vw, 620px) / 1572)", "--map: clamp(0.36px, calc(100vw / 3000), 0.62px)"],
  "../app/components/zimbabwe/Country.tsx": [
    "text-[clamp(12px,3.75vw,13.5px)]", "lg:text-[max(16px,calc(36*var(--map)))]", "leading-[1.18]",
    "text-[clamp(11.5px,3.6vw,13px)]", "lg:text-[max(15px,calc(33*var(--map)))]", "lg:mt-0.5",
    "ml-[calc(-1070*var(--map))]", "lg:ml-[calc(-860*var(--map))]", "min-[1340px]:left-[--bx]",
  ],
};

/** The lines of words on the map in a window that is `wide`: left, top, right, bottom, and a unit of the map in pixels. */
function linesAt(wide: number) {
  const phone = wide < 900;
  const unit = phone ? Math.min(wide, 620) / 1572 : clamp(wide / 3000, 0.36, 0.62);
  const sizes = phone ? [clamp(0.0375 * wide, 12, 13.5), clamp(0.036 * wide, 11.5, 13)] : [Math.max(16, 36 * unit), Math.max(15, 33 * unit)];
  const from = wide / 2 - (phone ? 1070 : 860) * unit;
  const gap = phone ? 0 : 2;
  const lines = spots.flatMap(({ name, words, small = words }) => {
    const [x, y, side, way] = wide < 1340 ? small : words;
    const long = WORDS[name].map((ems, i) => ems * sizes[i]);
    const high = sizes.map((size) => 1.18 * size);
    const all = high[0] + gap + high[1];
    const top = y * unit - { above: all, beside: all / 2, below: 0 }[way];
    return long.map((length, i) => {
      const left = from + x * unit - { left: 0, middle: length / 2, right: length }[side];
      const upper = top + i * (high[0] + gap);
      return { name, box: [left, upper, left + length, upper + high[i]] as const };
    });
  });
  return { lines, unit, from };
}

test("the words on the map keep clear of each other, of other places and of the edge, however wide the window is", () => {
  for (const [file, sizes] of Object.entries(SIZES)) {
    const text = readFileSync(new URL(file, import.meta.url), "utf8");
    for (const size of sizes) assert.ok(text.includes(size), `${size} is not in ${file} any more: this test has to know the new one`);
  }
  const lie = (a: readonly number[], b: readonly number[]) => Math.min(a[2], b[2]) > Math.max(a[0], b[0]) && Math.min(a[3], b[3]) > Math.max(a[1], b[1]);
  for (let wide = 320; wide <= 2000; wide++) {
    const { lines, unit, from } = linesAt(wide);
    lines.forEach(({ name, box }, i) => {
      assert.ok(box[0] >= 6 && box[2] <= wide - 6, `${name} is at the edge of ${wide}`);
      for (const other of lines.slice(i + 1)) assert.ok(other.name === name || !lie(box, other.box), `${name} lies on ${other.name} at ${wide}`);
      for (const other of spots) {
        // A finger may miss a place by this much, so its box is bigger than the drawing
        const [left, top, right, bottom] = other.box.map((n, k) => (k < 2 ? n + 20 : n - 20) * unit);
        assert.ok(other.name === name || !lie(box, [from + left, top, from + right, bottom]), `${name} lies on the drawing of ${other.name} at ${wide}`);
      }
    });
  }
});

// ---------------------------------------------------------------- the rock paintings

for (const [name, frieze] of Object.entries({ WIDE, NARROW })) {
  test(`everybody on the ${name.toLowerCase()} rock runs to the right, on legs that are drawn`, async () => {
    const file = read(name === "WIDE" ? "paintings.json" : "paintings-small.json");
    const drawn = new Set(allDrawings(frieze));
    for (const one of drawn) assert.ok(one in file.sheets, `${one} is not in the file`);
    await fc.assert(
      fc.property(fc.constantFrom(...frieze.runners), real(0, 1), real(0, 1), (runner, a, b) => {
        const [now, later] = [poseOf(runner, Math.min(a, b)), poseOf(runner, Math.max(a, b))];
        assert.ok(later.x >= now.x);
        assert.ok(Number.isInteger(now.legs) && Number.isFinite(now.up) && Math.abs(now.turn) < 30);
        for (const one of drawingsOf(runner, now.legs)) assert.ok(drawn.has(one));
        assert.equal(aboutOf(runner.kind).length, 2);
      }),
    );
    frieze.runners.forEach(({ y }, i) => assert.ok(i === 0 || y >= frieze.runners[i - 1].y, "those in front come last"));
  });
}

// ---------------------------------------------------------------- the Sleeping Pool and Kariba

test("rings on the water get wider and weaker, follow each other, and then the water is still", async () => {
  await fc.assert(
    fc.property(real(0, 6), real(0, 0.2), (seconds, step) => {
      const rings = ringsAfter(seconds);
      rings.forEach(({ radius, left }, i) => {
        assert.ok(radius >= 5 && radius < 156 && left > 0 && left <= 1);
        if (i) assert.ok(radius < rings[i - 1].radius, "a later ring is inside of the one before it");
      });
      const widest = (at: number) => Math.max(0, ...ringsAfter(at).map(({ radius }) => radius));
      if (seconds + step < 2.7) assert.ok(widest(seconds + step) >= widest(seconds));
      assert.equal(ringsAfter(GONE + step).length, 0);
    }),
  );
});

test("a cormorant leaves its branch without a jump, to the right and up, and is gone in the end", async () => {
  const seat = fc.tuple(real(0, 1400), real(100, 500), fc.constantFrom(1, -1));
  await fc.assert(
    fc.property(seat, fc.nat(8), real(0, 8), real(300, 1500), (own, number, seconds, far) => {
      const [now, later] = [birdAt(own, number, seconds, far), birdAt(own, number, seconds + 0.01, far)];
      if (now.wings === null) assert.ok(now.x === own[0] && now.y === own[1] && now.face === own[2]);
      else {
        assert.ok(now.wings >= 0 && now.wings < WINGS && now.face === 1);
        assert.ok(later.x >= now.x && Math.hypot(later.x - now.x, later.y - now.y) < 9);
      }
      assert.ok(now.left >= 0 && now.left <= 1 && now.size > 0.4 && now.size <= 1);
      near(birdAt(own, number, flown(number + 1) + 1e-6, far).left, 0, 1e-9);
      // Its feet leave the branch where they are, and its body is right above them
      let goes = 0;
      while (birdAt(own, number, goes, far).wings === null) goes += 0.01;
      const first = birdAt(own, number, goes, far);
      assert.ok(Math.abs(first.x - own[0]) < 5 && first.y > own[1] - 18 && first.y < own[1] - 10, `it starts at ${first.y - own[1]}`);
    }),
  );
});

// ---------------------------------------------------------------- the flame lily

/** Where the end of a part is, measured from the heart, when it is turned back and stretched like that. */
function endOf(part: (typeof petals)[number], held: ReturnType<typeof heldAt>): { down: number; far: number } {
  const way = ((part.axis + held.turn) * Math.PI) / 180;
  return { down: Math.sin(way) * held.long, far: Math.abs(Math.cos(way)) * held.long };
}

test("the lily begins as a narrow bud that hangs down, and ends exactly as it was drawn", () => {
  const [bud, open] = [bloomAt(0), bloomAt(OPEN)];
  assert.ok(bud.bud === 0 && open.bud === 1 && open.heart === 1);
  bud.petals.forEach((held, i) => {
    const { down, far } = endOf(petals[i], held);
    assert.ok(down > 0.4 && far < 0.3 * down && held.wide < 0.6, `petal ${i} is not in the bud`);
  });
  assert.ok(bud.stamens.every(({ seen }) => !seen));
  for (const held of [...open.petals, ...open.stamens]) assert.deepEqual(held, { turn: 0, long: 1, wide: 1, seen: true });
});

test("its petals sweep up on their own side and none of them jumps", async () => {
  await fc.assert(
    fc.property(real(0, OPEN + 0.5), (seconds) => {
      const [now, soon] = [bloomAt(seconds), bloomAt(seconds + 1 / 120)];
      for (const [parts, a, b] of [[petals, now.petals, soon.petals], [stamens, now.stamens, soon.stamens]] as const) {
        parts.forEach((part, i) => {
          const [one, two] = [a[i], b[i]];
          assert.ok([one.turn, one.long, one.wide].every(Number.isFinite) && one.long > 0 && one.long < 1.6 && one.wide > 0 && one.wide <= 1);
          const [p, q] = [endOf(part, one), endOf(part, two)];
          assert.ok(Math.hypot(p.down - q.down, p.far - q.far) < 0.16, `${part.sheet} jumps at ${seconds}`);
          // Turned back towards the bud, or a little past its place, but never over to the other side
          assert.ok(one.turn * part.side > -14 && one.turn * part.side < 181);
        });
      }
      assert.ok(now.bud >= 0 && now.bud <= 1 && soon.bud >= now.bud);
    }),
  );
  assert.ok(OPEN < 3, "with its stem it has to be done in less than five seconds");
});
