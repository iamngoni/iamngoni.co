//
//  iamngoni.dev
//  chevrons.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The chevron pattern from the top of the great wall, with a year of commits in it: one tooth for
 * each week, higher for more.
 */
import { outline } from "../shape";
import { Sheet } from "../sheet";

/** How wide one week is before the band is made to fit its place. */
export const WEEK = 16.8;
/** How high a week with this many commits stands. */
export const toothHeight = (commits: number) => 6.5 + 2.86 * Math.sqrt(commits);

/** One project's year. The zigzag stands on a course of flat stones whose upper edge is at 0. */
export function drawChevrons(sheet: Sheet, weeks: readonly number[]): void {
  const random = sheet.random;
  const n = weeks.length;
  const long = n * WEEK;
  const when = (x: number) => 0.1 + (0.8 * x) / long;
  sheet.guide(-12, 0, long + 12, 0, { press: 0.5, at: 0, lasts: 0.12 });

  const edges = [0];
  for (let i = 1; i <= n; i++) edges.push(i * WEEK + random.normal(0, 0.5));
  weeks.forEach((commits, i) => {
    const h = toothHeight(commits);
    const left = edges[i];
    const right = edges[i + 1];
    const px = (left + right) / 2 + random.normal(0, 0.35);
    const py = -h + random.normal(0, 0.4);
    const at = when(left);
    const lasts = 0.012;
    const thick = 3 + Math.min(1.8, h * 0.03);
    const busy = Math.min(1, h / 60);

    // Two long stones lean against each other
    [
      { fx: left, side: 1 },
      { fx: right, side: -1 },
    ].forEach(({ fx, side }, m) => {
      const fy = -0.6;
      const d = Math.hypot(px - fx, py - fy);
      const dx = (px - fx) / d;
      const dy = (py - fy) / d;
      const kx = -dy * side;
      const ky = dx * side;
      const inner = [
        fx + dx * thick * 0.4,
        fy + dy * thick * 0.4,
        px,
        py,
        px + kx * thick * 0.9 - dx * thick * 0.8,
        py + ky * thick * 0.9 - dy * thick * 0.8,
        fx + kx * thick + dx * thick * 0.1,
        fy + ky * thick + dy * thick * 0.1,
      ];
      const start = at + 0.006 * m;
      sheet.line([fx, fy, px, py], {
        width: 1.15 + 0.35 * busy,
        press: 0.5 + 0.32 * busy,
        wobble: 0.25,
        over: 1,
        rise: 0.06,
        fall: 0.15,
        least: 0.5,
        step: 3,
        at: start,
        lasts,
      });
      sheet.line([inner[6], inner[7], inner[4], inner[5]], {
        width: 1,
        press: 0.36 + 0.26 * busy,
        wobble: 0.25,
        fall: 0.2,
        step: 3,
        at: start + lasts * 0.5,
        lasts,
      });
      if (h > 13) {
        sheet.hatch(outline(inner), {
          angle: side > 0 ? -62 : -20,
          gap: 3.2,
          press: side > 0 ? 0.26 : 0.42,
          width: 1.1,
          inset: 0.2,
          when: start + lasts,
          lasts: lasts * 0.3,
        });
      }
    });

    if (h > 11) {
      // The hollow behind them lies in the shade
      const hollow = outline([
        left + thick * 1.5,
        -0.6,
        px,
        py + thick * 1.9,
        right - thick * 1.5,
        -0.6,
      ]);
      sheet.hatch(hollow, {
        angle: -58,
        gap: 2.7,
        press: 0.5 + 0.26 * busy,
        width: 1.5,
        inset: 0.1,
        when: at + lasts * 1.5,
        lasts: lasts * 0.3,
        miss: 0,
      });
      if (h > 26) {
        sheet.hatch(hollow, {
          angle: -34,
          gap: 3.2,
          press: 0.44,
          width: 1.5,
          inset: 0.4,
          when: at + lasts * 2,
          lasts: lasts * 0.3,
        });
      }
    }

    // The flat stone below
    sheet.line([left + 0.8, 7.2, right - 0.9, 7], {
      width: 1.25,
      press: 0.62,
      wobble: 0.25,
      rise: 0.12,
      fall: 0.2,
      step: 3,
      at,
      lasts,
    });
    sheet.line([right - 0.6, 0.6, right - 0.9, 6.8], {
      width: 1.1,
      press: 0.52,
      wobble: 0.1,
      step: 2,
      at,
      lasts: lasts * 0.5,
    });
    if (random.next() < 0.5) {
      sheet.line([left + 1, 0.5, right - 1.6, 0.4], {
        width: 1,
        press: 0.34,
        wobble: 0.2,
        step: 3,
        at,
        lasts,
      });
    }
    if (random.next() < 0.26) {
      for (let j = 0; j < 4; j++) {
        const x = left + 3 + j * 2.7;
        sheet.line([x + 1.2, 1.6, x - 1, 5.8], {
          width: 0.95,
          press: 0.36,
          wobble: 0.1,
          step: 2,
          at: at + lasts,
          lasts: lasts * 0.2,
        });
      }
    }
  });
}

/** One week in blue, for the pointer. `x`, `width` and `high` are the tooth's place on the paper. */
export function drawWeek(sheet: Sheet, x: number, width: number, high: number, ground: number): void {
  const first = sheet.length;
  const corners = [
    [x, ground],
    [x + width, ground],
    [x + width / 2, ground - high],
  ];
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 3];
    sheet.line([a[0], a[1], b[0], b[1]], {
      width: 2,
      press: 0.95,
      wobble: 0.3,
      over: 2,
      rise: 0.05,
      fall: 0.1,
      least: 0.6,
      lasts: 0.6,
    });
  });
  sheet.hatch(outline(corners.flat()), {
    angle: -58,
    gap: 2.4,
    press: 0.7,
    width: 1.8,
    inset: 0.4,
    when: 0.4,
    lasts: 0.3,
    miss: 0,
  });
  sheet.tint(first);
}
