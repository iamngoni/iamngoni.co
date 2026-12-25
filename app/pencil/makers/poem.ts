//
//  iamngoni.dev
//  poem.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** A poem as a dry stone wall: small and finished in the list, big and growing line by line on its page. */
import { clamp, cloud, type Field } from "../field";
import { mark, rim, slab, smallStones } from "../masonry";
import type { PoemLayout } from "../measure";
import { box, type Box } from "../shape";
import { Sheet } from "../sheet";
import { meadow, ring } from "../stones";

/** A small wall for the list of poems, with its shade and the grass before it. */
export function drawPoemWall(sheet: Sheet, layout: PoemLayout, top = 0): void {
  const { stones, width, height } = layout;
  const random = sheet.random;
  const ground = top + height;
  const n = stones.length;
  const places = stones.map(([x0, y0, x1, y1]): Box => [x0, y0 + top, x1, y1 + top]);
  const patch = cloud(n, [5, 2]);
  smallStones(
    sheet,
    places,
    (i) => {
      const [x0, y0] = places[i];
      const dark = patch(x0 / 9, y0 / 9) > 0.66 ? 0.3 : 0;
      return clamp(0.26 + dark + random.normal(0, 0.08) - (0.12 * x0) / width);
    },
    (i) => 0.1 + (0.76 * i) / n,
    { ink: 1.24, width: 1.13, joint: 0.46, lasts: 0.01 },
  );

  const stain = cloud(n + 3, [[22, 9], 6]);
  const tone: Field = (x, y) => {
    const lean = (width * 0.0909 * (ground - y)) / height;
    if (x <= lean || x >= width - lean || y <= top || y >= ground) return 0;
    return clamp(0.44 * Math.exp(-(x - lean) / (width * 0.16)) + (stain(x, y) > 0.8 ? 0.3 : 0));
  };
  for (const [angle, above, most, gap] of [
    [-56, 0.14, 0.42, 3.8],
    [-38, 0.46, 0.4, 4],
  ]) {
    sheet.shade(tone, {
      angle,
      above,
      most,
      gap,
      span: 0.6,
      width: 1.7,
      box: [0, top, width, ground],
      reach: [10, 36],
      when: 0.9,
      bow: 0.8,
    });
  }
  for (let i = 0; i < 3; i++) {
    const y = ground + 2 + i * 2;
    sheet.line([-random.uniform(8, 26), y, width - random.uniform(4, 30), y], {
      width: 1.6,
      press: 0.5 - 0.12 * i,
      at: 0.95,
      lasts: 0.02,
    });
  }
  meadow(sheet, -12, width + 14, Math.max(3, Math.floor(width / 22)), ground + 3, {
    tall: [5, 14],
    press: 0.48,
    when: 0.98,
  });
}

/** The big wall beside a poem. Every line has its own share of the time, so it can wait for the reader. */
export function drawPoemStones(sheet: Sheet, { stones }: PoemLayout): void {
  const random = sheet.random;
  const each = 1 / stones.length;
  stones.forEach(([x0, y0, x1, y1], i) => {
    slab(sheet, [x0 + 0.5, y0 + 0.6, x1 - 0.5, y1 - 0.6], {
      at: i * each,
      lasts: each * 0.8,
      tone: clamp(0.4 + random.normal(0, 0.14) + (random.next() < 0.2 ? 0.3 : 0), 0.1, 0.7),
      width: 1.3,
    });
  });
}

/** The stones of the lines nobody has read yet, in light blue. */
export function drawPoemRest(sheet: Sheet, { stones }: PoemLayout, read: number): void {
  stones.forEach((place, i) => {
    if (i < read) return;
    // Every stone is drawn by itself, so it stays as it is when the ones before it are laid
    const own = new Sheet(i + 1);
    ring(own, rim(own.random, place, 0.7), { press: 0.5, width: 1.15, at: 0, lasts: 0.3 });
    sheet.join(own);
  });
}

/** The stone of the line under the eye. */
export function drawPoemLine(sheet: Sheet, { stones }: PoemLayout, line: number): void {
  const place = stones[line];
  if (!place) return;
  const [x0, y0, x1, y1] = place;
  sheet.hatch(box(x0 + 3, y0 + 3, x1 - 3, y1 - 3), {
    angle: -56,
    gap: 4.4,
    press: 0.5,
    width: 1.8,
    when: 0.3,
    lasts: 0.4,
  });
  sheet.tint(0);
  mark(sheet, place);
}
