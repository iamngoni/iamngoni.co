//
//  iamngoni.dev
//  moving.test.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** What moves or opens: places of labels, how far an app has started, and the word of a locked poem. */
import assert from "node:assert/strict";
import test from "node:test";
import { glide } from "../app/lib/progress";
import { decryptProtectedContent, isWrongWord, type ProtectedContent } from "../app/lib/protected-content";
import { fit, shareOf } from "../app/lib/runner";
import { slipAt } from "../app/lib/slip";
import { spread } from "../app/lib/spread";
import { fc } from "./pinned";

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

test("labels never cover each other and move as little as they can", async () => {
  const label = fc.record({ want: fc.integer({ min: 0, max: 600 }), size: fc.integer({ min: 10, max: 40 }) });
  await fc.assert(
    fc.property(fc.array(label, { minLength: 1, maxLength: 14 }), fc.integer({ min: 0, max: 12 }), (labels, gap) => {
      labels.sort((a, b) => a.want - b.want);
      const wanted = labels.map(({ want }) => want);
      const sizes = labels.map(({ size }) => size);
      const places = spread(wanted, sizes, gap, 0, 1200);
      assert.equal(places.length, labels.length);
      places.forEach((place, i) => {
        assert.ok(place - sizes[i] / 2 >= -1e-6 && place + sizes[i] / 2 <= 1200 + 1e-6);
        if (i) assert.ok(place - places[i - 1] >= (sizes[i] + sizes[i - 1]) / 2 + gap - 1e-6);
      });
      const free = wanted.every(
        (want, i) =>
          want >= sizes[i] / 2 && (!i || want - wanted[i - 1] >= (sizes[i] + sizes[i - 1]) / 2 + gap),
      );
      if (free) assert.ok(places.every((place, i) => near(place, wanted[i])));
    }),
  );
  assert.deepEqual(spread([], [], 4, 0, 10), []);
});

test("the slip lies next to what is pointed at, never on it, and always on the page", async () => {
  const n = (min: number, max: number) => fc.integer({ min, max });
  await fc.assert(
    fc.property(n(320, 1600), n(500, 1000), n(0, 1600), n(80, 900), n(0, 40), n(0, 90), n(80, 290), n(40, 100), fc.boolean(), (w, h, x, y, wide, high, width, height, beside) => {
      const page = [12, 8, w - 12, h - 8] as const;
      const spot = [Math.min(x, w - wide), y, Math.min(x, w - wide) + wide, y + high] as const;
      const [left, top] = slipAt(spot, [width, height], page, beside);
      assert.ok(left >= page[0] && left + width <= page[2]);
      assert.ok(top >= page[1] && top + height <= page[3]);
      const over = left < spot[2] && left + width > spot[0] && top < spot[3] && top + height > spot[1];
      // Beside a thing there has to be room for it at all
      if (!beside || w > 2 * (width + 60) + wide) assert.ok(!over);
    }),
  );
  // Clear of the foot of a low tooth, and as high as a high one
  assert.deepEqual(slipAt([500, 68, 517, 75], [170, 62], [-124, -300, 1016, 500], true), [290, -1]);
  assert.deepEqual(slipAt([500, -10, 517, 75], [170, 62], [-124, -300, 1016, 500], true), [290, -34]);
  // What stands before the drawing stays free
  assert.deepEqual(slipAt([50, 60, 67, 75], [170, 62], [-420, -300, 1016, 500], true)[0], 107);
});

test("a bar only moves on, and never past its goal while something is missing", async () => {
  await fc.assert(
    fc.property(fc.double({ min: 0, max: 1, noNaN: true }), fc.double({ min: 0, max: 0.94, noNaN: true }), fc.nat(60_000), fc.nat(400), (shown, goal, since, passed) => {
      const next = glide(shown, goal, since, passed);
      assert.ok(next >= shown);
      assert.ok(next <= Math.max(shown, goal + 0.1));
    }),
  );
  let shown = 0;
  for (let i = 0; i < 200 && shown < 1; i++) shown = glide(shown, 1, i * 16, 16);
  assert.equal(shown, 1);
});

test("an app is further with every file that arrives", async () => {
  const files = ["flutter_bootstrap.js", "canvaskit/canvaskit.js", "canvaskit/canvaskit.wasm", "main.dart.js?v=2", "assets/FontManifest.json", "x.png"];
  await fc.assert(
    fc.property(fc.subarray(files), fc.constantFrom(...files), (some, one) => {
      const at = (list: string[]) => shareOf(list.map((file) => `https://iamngoni.dev/apps/parkade/${file}`));
      assert.ok(at(some) > 0 && at(some) < 1);
      assert.ok(at([...some, one]) >= at(some));
    }),
  );
});

test("an app fits into every room", async () => {
  const side = fc.integer({ min: 200, max: 2000 });
  await fc.assert(
    fc.property(side, side, fc.constantFrom({ width: 390, height: 844 }, { width: 1112, height: 695 }), fc.boolean(), (width, height, app, free) => {
      const { width: w, height: h, scale, turned } = fit({ width, height }, app, free);
      const [wide, high] = turned ? [h * scale, w * scale] : [w * scale, h * scale];
      assert.ok(wide <= width + 1e-6 && high <= height + 1e-6);
      assert.ok(near(wide, width) || near(high, height));
      if (free && app.width > app.height) assert.ok(near(wide, width) && near(high, height));
    }),
  );
});

/** A text of my own, locked the way the real one is. */
async function lock(text: string, word: string): Promise<ProtectedContent> {
  const { subtle } = crypto;
  const salt = new Uint8Array(16).fill(7);
  const iv = new Uint8Array(12).fill(9);
  const base = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64");
  const material = await subtle.importKey("raw", new TextEncoder().encode(word), "PBKDF2", false, ["deriveKey"]);
  const key = await subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 10 },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt"],
  );
  const locked = await subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(text));
  return { kdf: "PBKDF2-SHA-256", iterations: 10, salt: base(salt), iv: base(iv), ciphertext: base(new Uint8Array(locked)) };
}

test("the right word opens a text, and every other word is told apart from a real failure", async () => {
  await fc.assert(
    fc.asyncProperty(fc.string({ unit: "grapheme" }), fc.string({ minLength: 1 }), fc.string({ minLength: 1 }), async (text, word, other) => {
      const locked = await lock(text, word);
      assert.equal(await decryptProtectedContent(locked, word), text);
      if (other !== word) {
        await assert.rejects(decryptProtectedContent(locked, other), (error) => isWrongWord(error));
      }
    }),
    { numRuns: 60 },
  );
  assert.ok(!isWrongWord(new Error("This browser cannot unlock protected posts.")));
});
