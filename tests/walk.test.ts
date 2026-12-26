//
//  iamngoni.dev
//  walk.test.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The walk into the narrow passage: it follows the scroll, stays between the walls, and all strokes have a place. */
import assert from "node:assert/strict";
import test from "node:test";
import { LONG, METRE, PART, STRIP, TALL } from "../app/pencil/makers/corridor";
import { make } from "../app/pencil/makers/index";
import { POINT_BYTES } from "../app/pencil/strokes";
import { farAt, middleOf, walkerAt, wallsOf } from "../app/pencil/walk";
import { fc } from "./pinned";

const number = (min: number, max: number) => fc.double({ min, max, noNaN: true });

test("scrolling on is walking on, from the grass into the passage and never out of it", async () => {
  await fc.assert(
    fc.property(number(-3000, 3000), number(0, 900), number(300, 900), number(400, 1500), (top, more, height, high) => {
      const [before, after] = [farAt(top, height, high), farAt(top - more, height, high)];
      assert.ok(after >= before);
      assert.ok(before >= -4 && after <= LONG / 2);
    }),
  );
  assert.ok(farAt(900, 600, 900) < -3, "it begins before the walls");
  assert.ok(farAt(100, 600, 900) > 1, "in the middle of the window one is inside");
});

test("one walks in the middle of the path and looks where it goes", async () => {
  await fc.assert(
    fc.property(number(-4, 12), (far) => {
      const { x, high, turn } = walkerAt(far);
      assert.equal(x, middleOf(far));
      assert.ok(Math.abs(high - 1.6) < 0.02);
      assert.ok(turn >= 0 && turn < 0.8);
    }),
  );
  assert.equal(middleOf(-3), 0);
});

test("every stroke of the passage is on a wall, on the floor or in the grass", () => {
  const { strokes } = make({ part: "corridor", width: 0, height: 0, seed: 31, options: {} });
  const points = new DataView(strokes.points);
  const seen = new Set<number>();
  for (let i = 0; i < strokes.pointCount; i++) {
    const [x, y] = [0, 4].map((offset) => points.getFloat32(i * POINT_BYTES + offset, true));
    if (x === 0 && y === 0) continue;
    const part = Math.floor((x + 500) / STRIP);
    seen.add(part);
    assert.ok(part >= 0 && part <= PART.grass, `${x} is on no strip`);
    assert.ok(y > -4.4 * METRE && y < (Math.max(...TALL) + 0.2) * METRE, `${y} is too high or too low`);
  }
  assert.equal(seen.size, Object.keys(PART).length);
  assert.ok(strokes.pointCount < 160_000, `${strokes.pointCount} points are too many for a phone`);
  assert.equal(wallsOf().length % 6, 0);
});
