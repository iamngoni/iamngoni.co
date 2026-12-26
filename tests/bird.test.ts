//
//  iamngoni.dev
//  bird.test.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The bird that comes along: its ways, the places it chooses, and that there is a drawing for all it does. */
import assert from "node:assert/strict";
import { test } from "node:test";
import * as fc from "fast-check";
import { FRAMES, poseOf } from "../app/bird/frames";
import { bestPlace, draws, inTheAir, intoOf, KEEPS, nearestTo, shareOf, Way, wayTo, type Going, type Place } from "../app/bird/way";
import { Wings } from "../app/bird/wings";
import { HEADS } from "../app/components/pencil/heads";
import { newestOf } from "../app/lib/wall";
import { birdHeight } from "../app/pencil/makers/birds";
import { make } from "../app/pencil/makers/index";
import "./pinned";

const number = (min: number, max: number) => fc.double({ min, max, noNaN: true });
const going: fc.Arbitrary<Going> = fc.record({ x: number(0, 2000), y: number(0, 14_000), vx: number(-900, 900), vy: number(-900, 900) });
const faces = fc.constantFrom(undefined, 1 as const, -1 as const);
const place: fc.Arbitrary<Place> = fc.record({ x: number(0, 2000), y: number(0, 14_000), kind: fc.constantFrom("", "low", "best"), faces });
const near = (a: number, b: number, by: number) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);

test("a way begins and ends where it should, with the speed it should have, and never jumps", async () => {
  await fc.assert(
    fc.property(going, going, number(0.5, 6), (from, to, lasts) => {
      const way = new Way(from, to, lasts);
      for (const [time, end] of [[0, from], [lasts, to], [-1, from], [lasts + 1, to]] as const) {
        const at = way.at(time);
        for (const key of ["x", "y", "vx", "vy"] as const) near(at[key], end[key], 0.01);
      }
      // Its speed is the slope of its place
      for (let i = 1; i < 20; i++) {
        const [a, b] = [way.at((i / 20) * lasts - 1e-4), way.at((i / 20) * lasts + 1e-4)];
        const { vx, vy } = way.at((i / 20) * lasts);
        near((b.x - a.x) / 2e-4, vx, 0.5);
        near((b.y - a.y) / 2e-4, vy, 0.5);
      }
    }),
  );
});

test("it lands on its place slowly and the right way round, and takes no more than a few seconds", async () => {
  await fc.assert(
    fc.property(going, place, number(-6000, 6000), (from, to, hurry) => {
      const way = wayTo(from, to, hurry);
      const end = way.at(way.lasts);
      near(end.x, to.x, 0.01);
      near(end.y, to.y, 0.01);
      assert.ok(Math.hypot(end.vx, end.vy) < 120);
      if (to.faces) assert.equal(Math.sign(end.vx), to.faces);
      assert.ok(way.lasts >= 0.5 && way.lasts < 7);
    }),
  );
});

test("it chooses a place that stays in the window, a low one only when there is no other as good", async () => {
  await fc.assert(
    fc.property(fc.array(fc.option(place)), number(0, 13_000), number(400, 1500), fc.nat(5), (places, top, high, but) => {
      const view = { top, high };
      const found = bestPlace(places, view, but);
      if (found < 0) return;
      const share = shareOf(places[found]!, view);
      assert.notEqual(found, but);
      assert.ok(share > KEEPS[0] && share < KEEPS[1]);
    }),
  );
  const view = { top: 0, high: 1000 };
  assert.equal(bestPlace([{ x: 0, y: 400, kind: "low" }, { x: 0, y: 600 }], view), 1);
  assert.equal(bestPlace([{ x: 0, y: 400 }, { x: 0, y: 800, kind: "best" }], view), 1);
  assert.equal(bestPlace([{ x: 0, y: 400, kind: "low" }, null, { x: 0, y: 1600 }], view), 0);
  assert.equal(bestPlace([{ x: 0, y: 40 }], view), -1);
});

test("the map and the smoke over the falls take it in as soon as it sees them, and the map holds still in the window", async () => {
  const view = { top: 0, high: 1000 };
  for (const kind of ["smoke", "map"] as const) {
    assert.equal(bestPlace([{ x: 0, y: 400 }, { x: 0, y: 860, kind }], view), 1);
    assert.equal(intoOf({ x: 0, y: 0, kind }), kind);
    assert.ok(draws({ x: 0, y: 0, kind }));
  }
  assert.ok(draws({ x: 0, y: 0, kind: "best" }) && !draws({ x: 0, y: 0, kind: "low" }) && !draws({ x: 0, y: 0 }) && !draws(null));
  assert.equal(intoOf({ x: 0, y: 0, kind: "best" }), undefined);
  await fc.assert(
    fc.property(place, number(0, 13_000), number(-900, 900), number(400, 1500), (one, now, ahead, high) => {
      const soon = { top: now + ahead, high, now };
      const still = { top: now, high };
      near(shareOf({ ...one, kind: "map" }, soon), shareOf({ ...one, kind: "map" }, still), 1e-9);
      near(shareOf({ ...one, kind: "" }, soon) + ahead / high, shareOf({ ...one, kind: "" }, still), 1e-9);
    }),
  );
});

test("without a place it flies inside the window, and it finds the nearest one of all", async () => {
  await fc.assert(
    fc.property(number(0, 9000), number(400, 1500), number(320, 2600), number(0, 1), (top, high, wide, share) => {
      const { x, y } = inTheAir({ top, high }, wide, share * wide);
      assert.ok(x > 0 && x < wide && y > top && y < top + high);
    }),
  );
  assert.equal(nearestTo([null, { x: 0, y: 900 }, { x: 40, y: 50 }], { x: 0, y: 0 }), 2);
  assert.equal(nearestTo([null], { x: 0, y: 0 }), -1);
});

test("there is a drawing for every moment of a flight, it always turns round through its turn, and looks where it should when it sits", async () => {
  const known = new Set<string>(FRAMES);
  await fc.assert(
    fc.property(fc.array(going, { minLength: 2, maxLength: 6 }), fc.constantFrom(1 as const, -1 as const), faces, (stops, head, looks) => {
      const wings = new Wings();
      wings.start(head);
      let since = 0;
      let before = wings.head;
      for (let i = 1; i < stops.length; i++) {
        const lands = i === stops.length - 1;
        const way = wayTo(stops[i - 1], { ...stops[i], faces: lands ? looks : undefined });
        for (let time = 0; time < way.lasts; time += 1 / 60) {
          since += 1 / 60;
          wings.go(1 / 60, { ...way.at(time), since, left: way.lasts - time, lands, faces: looks });
          assert.ok(known.has(wings.frame), wings.frame);
          assert.ok(Math.abs(wings.tilt) <= 45 && Math.abs(wings.lift) <= 1);
          if (wings.head !== before) assert.match(wings.frame, /^turn/);
          before = wings.head;
        }
      }
      if (looks) assert.equal(wings.head, looks);
    }),
  );
});

test("each drawing of the bird can be made, once, and nothing is seen through it", () => {
  assert.equal(new Set(FRAMES).size, FRAMES.length);
  for (const frame of FRAMES) {
    assert.ok(poseOf(frame));
    const { strokes, cover } = make({ part: "living", width: 0, height: 0, seed: 7, options: { frame, size: 84 } });
    assert.ok(strokes.first.length > 60, frame);
    assert.ok(cover?.length && cover.every((shape) => shape.length >= 6 && shape.every(Number.isFinite)), frame);
  }
});

test("it sits on the heads of the stone birds, and on the newest stones of the wall", () => {
  for (const [index, high] of Object.entries(HEADS)) near(birdHeight(Number(index)), high, 0.1);
  assert.deepEqual(newestOf([0, 50, 10, 30, 20, 40], 3), [10, 30]);
  assert.deepEqual(newestOf([0, 5, 10, 30, 20, 40], 3, 2), [10, 30]);
  assert.equal(newestOf([], 0), undefined);
});
