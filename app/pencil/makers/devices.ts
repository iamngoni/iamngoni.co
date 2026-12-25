//
//  iamngoni.dev
//  devices.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * What the projects run on: a laptop, a phone and a terminal window. The page places the picture or
 * the running app; these are only drawn around it.
 */
import { box, either, outline, without, type Box } from "../shape";
import type { Sheet } from "../sheet";
import { meadow } from "../stones";

const RAD = Math.PI / 180;

/** A box with round corners as x, y, x, y ..., closed. */
export function rounded([x0, y0, x1, y1]: Box, radius: number, n = 7): number[] {
  const out: number[] = [];
  for (const [cx, cy, from] of [
    [x1 - radius, y0 + radius, -90],
    [x1 - radius, y1 - radius, 0],
    [x0 + radius, y1 - radius, 90],
    [x0 + radius, y0 + radius, 180],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = (from + (90 * i) / (n - 1)) * RAD;
      out.push(cx + radius * Math.cos(a), cy + radius * Math.sin(a));
    }
  }
  out.push(out[0], out[1]);
  return out;
}

/** A closed outline in a few long pulls, the second time a little beside the first. */
function pull(
  sheet: Sheet,
  path: readonly number[],
  style: { width?: number; press?: number; at?: number; lasts?: number; twice?: number; wobble?: number } = {},
): void {
  const { width = 1.5, press = 0.8, at = 0.3, lasts = 0.06, twice = 0.6, wobble = 0.7 } = style;
  const random = sheet.random;
  const way = [0];
  for (let i = 2; i < path.length; i += 2) {
    way.push(way[way.length - 1] + Math.hypot(path[i] - path[i - 2], path[i + 1] - path[i - 1]));
  }
  const long = way[way.length - 1];
  const point = (s: number): [number, number] => {
    const t = ((s % long) + long) % long;
    let i = 1;
    while (i < way.length - 1 && way[i] < t) i += 1;
    const f = (t - way[i - 1]) / (way[i] - way[i - 1] || 1);
    return [
      path[2 * i - 2] + (path[2 * i] - path[2 * i - 2]) * f,
      path[2 * i - 1] + (path[2 * i + 1] - path[2 * i - 1]) * f,
    ];
  };
  const times = random.next() < twice ? 2 : 1;
  for (let t = 0; t < times; t++) {
    const start = random.uniform(0, long * 0.1);
    const end = start + long;
    const ox = random.normal(0, 0.8 * t);
    const oy = random.normal(0, 0.8 * t);
    for (let a = start; a < end; ) {
      const b = Math.min(end, a + random.uniform(0.16, 0.34) * long);
      const n = Math.max(4, Math.floor((b - a) / 7));
      const part: number[] = [];
      for (let i = 0; i < n; i++) {
        const [x, y] = point(a + ((b - a) * i) / (n - 1));
        part.push(x + ox, y + oy);
      }
      sheet.line(part, {
        width: width * (1 - 0.25 * t),
        press: press * (1 - 0.45 * t) * random.uniform(0.88, 1.08),
        wobble,
        over: 2,
        rise: 0.05,
        fall: 0.1,
        least: 0.45,
        step: 6,
        at: at + lasts * ((a / long) % 1),
        lasts: lasts * 0.3,
      });
      a = b < end ? b - 2 : end;
    }
  }
}

const around = ([x0, y0, x1, y1]: Box, by: number): Box => [x0 - by, y0 - by, x1 + by, y1 + by];

/** A laptop around the picture on its screen. */
export function drawLaptop(sheet: Sheet, screen: Box): void {
  const random = sheet.random;
  const [x0, y0, x1, y1] = screen;
  const k = (x1 - x0) / 604;
  const middle = (x0 + x1) / 2;
  const m = 13 * k;
  const lid: Box = [x0 - m, y0 - m, x1 + m, y1 + m + 5 * k];
  const lidEdge = rounded(lid, 15 * k);
  pull(sheet, lidEdge, { width: 1.7, press: 0.84, at: 0.2 });
  pull(sheet, rounded(around(screen, 1), 3), { width: 1.2, press: 0.6, at: 0.25, twice: 0 });
  sheet.line([middle - 1, y0 - m / 2, middle + 1, y0 - m / 2], {
    width: 2.6 * k,
    press: 0.8,
    wobble: 0,
    step: 1,
    at: 0.3,
  });
  sheet.hatch(without(outline(lidEdge), box(x0 - 1, y0 - 1, x1 + 1, y1 + 1)), {
    angle: -56,
    gap: 3,
    press: 0.46,
    width: 1.5,
    when: 0.32,
    lasts: 0.05,
  });

  const top = lid[3];
  const wide = 78 * k;
  const high = 15 * k;
  const base = [
    x0 - wide,
    top + 2,
    x1 + wide,
    top + 2,
    x1 + wide,
    top + high * 0.55,
    x1 + wide - 24 * k,
    top + high,
    x0 - wide + 24 * k,
    top + high,
    x0 - wide,
    top + high * 0.55,
    x0 - wide,
    top + 2,
  ];
  pull(sheet, base, { width: 1.6, press: 0.84, at: 0.34 });
  sheet.line(
    [middle - 52 * k, top + 2, middle - 46 * k, top + 6 * k, middle + 46 * k, top + 6 * k, middle + 52 * k, top + 2],
    { width: 1.2, press: 0.6, wobble: 0.2, step: 3, at: 0.4 },
  );
  sheet.hatch(without(outline(base), box(middle - 50 * k, top, middle + 50 * k, top + 6 * k)), {
    angle: -56,
    gap: 3.4,
    press: 0.4,
    width: 1.4,
    inset: 0.6,
    when: 0.4,
    lasts: 0.04,
  });
  for (let i = 0; i < 4; i++) {
    const y = top + high + 3 + i * 2.2;
    sheet.line(
      [x0 - wide + random.uniform(0, 30) * k, y, x1 + wide - random.uniform(20, 140) * k, y + random.normal(0, 0.5)],
      { width: 1.8, press: 0.52 - 0.11 * i, wobble: 0.6, at: 0.45, lasts: 0.02 },
    );
  }
  // No guide line runs over a picture in colour
  for (const y of [y0 - m, top + high]) {
    sheet.guide(x0 - wide - 26 * k, y, x1 + wide + 26 * k, y, {
      press: 0.42,
      twice: 0,
      over: 5,
      at: 0,
      lasts: 0.1,
    });
  }
  sheet.guide(middle, y0 - m - 26 * k, middle, y0 - 2, { press: 0.38, twice: 0, over: 4, at: 0, lasts: 0.1 });
}

/** How far a laptop reaches past its screen: to each side, above and below. */
export const laptopEdge = (width: number) => {
  const k = width / 604;
  return { side: 104 * k, top: 39 * k, bottom: 44 * k };
};

/** A phone or a tablet around its screen, standing on the ground, in the grass unless it is `bare`. */
export function drawHandset(sheet: Sheet, screen: Box, tablet = false, bare = false): void {
  const random = sheet.random;
  const [x0, y0, x1, y1] = screen;
  const h = y1 - y0;
  const w = x1 - x0;
  const k = tablet ? Math.max(0.6, w / 540) : w / 270;
  const m = 11 * k;
  const radius = (tablet ? 26 : 40) * k;
  const shell = around(screen, m);
  const outer = rounded(shell, radius);
  const inner = rounded(around(screen, 1), radius - m);
  pull(sheet, outer, { width: 1.8, press: 0.88, at: 0.2, twice: 1 });
  pull(sheet, inner, { width: 1.2, press: 0.62, at: 0.25, twice: 0 });
  sheet.hatch(without(outline(outer), outline(inner)), {
    angle: -56,
    gap: 2.8,
    press: 0.56,
    width: 1.5,
    inset: 0.6,
    when: 0.3,
    lasts: 0.05,
  });
  // A phone has its keys on the sides, a tablet on top
  const keys = tablet
    ? [[shell[1], 0.86, 0.92, -1]]
    : [
        [shell[2], 0.2, 0.3, 1],
        [shell[0], 0.15, 0.19, -1],
        [shell[0], 0.22, 0.29, -1],
        [shell[0], 0.305, 0.375, -1],
      ];
  for (const [edge, a, b, side] of keys) {
    const d = 3.2 * k * side;
    const path = tablet
      ? [x0 + w * a, edge, x0 + w * a + 2, edge + d, x0 + w * b - 2, edge + d, x0 + w * b, edge]
      : [edge, y0 + h * a, edge + d, y0 + h * a + 2, edge + d, y0 + h * b - 2, edge, y0 + h * b];
    sheet.line(path, { width: 1.3, press: 0.74, wobble: 0.2, step: 3, at: 0.32 });
  }
  const ground = shell[3];
  for (let i = 0; i < 5; i++) {
    const y = ground + 2 + i * 2;
    sheet.line([shell[0] - random.uniform(26, 60) * k, y, shell[2] - random.uniform(20, 90) * k, y], {
      width: 1.8,
      press: 0.6 - 0.11 * i,
      at: 0.4,
      lasts: 0.02,
    });
  }
  if (bare) return;
  meadow(sheet, x0 - 40 * k, x1 + 36 * k, tablet ? 14 : 9, ground + 4, { tall: [6, 17], press: 0.5, when: 0.5 });
}

/** How round the corners of a screen are. The page cuts the running app the same way. */
export const cornerOf = (width: number, tablet = false) =>
  tablet ? 15 * Math.max(0.6, width / 540) : (29 * width) / 270;

/** The frame of a terminal window, 34 units of it for the title. */
export function drawWindow(sheet: Sheet, frame: Box): void {
  const [x0, y0, x1, y1] = frame;
  pull(sheet, rounded(frame, 12), { width: 1.7, press: 0.84, at: 0.1 });
  sheet.line([x0 + 1, y0 + 34, x1 - 1, y0 + 34], { width: 1.2, press: 0.55, at: 0.3, lasts: 0.1 });
  for (let i = 0; i < 3; i++) {
    const path: number[] = [];
    for (let j = 0; j < 20; j++) {
      const t = (6.6 * j) / 19;
      path.push(x0 + 20 + i * 18 + 5 * Math.cos(t), y0 + 17.5 + 5 * Math.sin(t));
    }
    sheet.line(path, { width: 1.2, press: 0.7, wobble: 0.2, step: 2, at: 0.4, lasts: 0.05 });
  }
  sheet.hatch(without(box(x0 + 1, y0 + 1, x1 - 1, y0 + 34), box(x0 + 8, y0 + 6, x0 + 70, y0 + 29)), {
    angle: -56,
    gap: 5,
    press: 0.2,
    width: 1.4,
    inset: 1,
    when: 0.45,
    lasts: 0.1,
  });
  sheet.hatch(
    either(box(x0 + 2, y1 - 7, x1 - 2, y1 - 1), box(x0 + 1, y0 + 34, x0 + 6, y1 - 3)),
    { angle: -56, gap: 3.4, press: 0.42, width: 1.3, inset: 0.3, when: 0.6, lasts: 0.1 },
  );
}
