//
//  iamngoni.dev
//  rising.test.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The enclosure that rises from its plan: it ends exactly as the plan, and every stroke belongs to a side. */
import assert from "node:assert/strict";
import test from "node:test";
import { planOf } from "../app/lib/jobs";
import { RINGS, type PlanShape } from "../app/pencil/enclosure";
import { degreeOf, ENDS, STRIP } from "../app/pencil/makers/faces";
import { make } from "../app/pencil/makers/index";
import { bodyOf, standAt } from "../app/pencil/rising";
import { POINT_BYTES } from "../app/pencil/strokes";
import { fc } from "./pinned";

const share = fc.double({ min: 0, max: 1, noNaN: true });
const { months, walls } = planOf("2026-12-25");
const shape: PlanShape = { x: 400, y: 400, size: 333, months };

test("the walls only ever grow, we only ever go up, and the end is the plan itself", async () => {
  await fc.assert(
    fc.property(share, share, (a, b) => {
      const [before, after] = [standAt(Math.min(a, b)), standAt(Math.max(a, b))];
      assert.ok(after.built >= before.built && after.pitch >= before.pitch && after.turn >= before.turn);
    }),
  );
  assert.deepEqual(standAt(1), { built: 1, pitch: 90, turn: -0 });
  assert.deepEqual(standAt(7), standAt(1));
  assert.equal(standAt(0).built, 0);
  assert.equal(standAt(0.7).built, 1, "all walls stand before we look straight down");
});

test("every stroke lies on the side of a wall, or on one of its ends", () => {
  const high = 100;
  const { strokes } = make({ part: "faces", width: 800, height: 800, seed: 1, options: { shape, walls, high } });
  const points = new DataView(strokes.points);
  const most = STRIP * (ENDS + 2 * walls.length);
  let count = 0;
  for (let i = 0; i < strokes.pointCount; i++) {
    const [x, y] = [0, 4].map((offset) => points.getFloat32(i * POINT_BYTES + offset, true));
    if (x === 0 && y === 0) continue;
    count += 1;
    assert.ok(x > -100 && x < most, `${x} is on no strip`);
    assert.ok(y > -6 && y < high + 6, `${y} is above the wall`);
    const strip = Math.floor((x + 100) / STRIP);
    if (strip >= ENDS) continue;
    const [face, thick] = RINGS[strip >> 1];
    const degrees = (x - strip * STRIP) / degreeOf(shape.size, strip % 2 ? face - thick : face);
    assert.ok(degrees > 150 && degrees < 496, `${degrees} is outside of the enclosure`);
  }
  assert.ok(count > 5000);
});

test("the bodies of the walls have whole triangles with a foot and a top", () => {
  const body = bodyOf(shape, walls);
  assert.equal(body.length % 12, 0);
  assert.ok(body.every(Number.isFinite));
  for (let i = 0; i < body.length; i += 4) assert.ok([0, 1].includes(body[i + 2]) && [0, 1].includes(body[i + 3]));
});
