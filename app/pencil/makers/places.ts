//
//  iamngoni.dev
//  places.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Places at Great Zimbabwe for the quieter pages: the moon behind a wall, a doorway that is walled up
 * with one stone missing or stands open, and a wall that has come down in the middle.
 */
import { between, clamp, cloud, ease, type Field } from "../field";
import { rim, slab, smallStones } from "../masonry";
import { Drift } from "../random";
import { both, outline, type Box } from "../shape";
import { Sheet } from "../sheet";
import { meadow, ring } from "../stones";
import { makePassage } from "./passage";

/** A piece of night, hatched loosely around a moon that is only bare paper. */
export function drawNight(
  sheet: Sheet,
  moon: { x: number; y: number; radius: number },
  width: number,
  height: number,
  hidden: (x: number, y: number) => boolean = () => false,
): void {
  const { x, y, radius } = moon;
  const night = new Sheet(3);
  const soft = cloud(3, [[18, 30], 7]);
  const area: Box = [x - width / 2, y - height / 2, x + width / 2, y + height / 2];
  const dark: Field = (px, py) => {
    const u = Math.abs(px - x) / (width / 2);
    const v = Math.abs(py - y) / (height / 2);
    const near = (Math.hypot(px - x, py - y) - radius) / (radius * 0.9);
    return (
      clamp(1.1 - (Math.pow(u, 2.6) + Math.pow(v, 2.6)) - 0.55 * (soft(px, py) - 0.5)) *
      (0.62 + 0.38 * Math.exp(-near * near))
    );
  };
  for (const [angle, above, span, most, gap] of [
    [-56, 0.1, 0.6, 0.5, 3.9],
    [-38, 0.34, 0.5, 0.46, 4],
    [-70, 0.62, 0.36, 0.44, 4],
  ]) {
    night.shade(dark, {
      angle,
      above,
      span,
      most,
      gap,
      width: 1.9,
      box: area,
      reach: [18, 62],
      when: (px) => 0.3 + (0.5 * (px - area[0])) / width,
      bow: 1,
    });
  }
  night.hide((px, py) => Math.hypot(px - x, py - y) < radius - 0.4);
  const edge: number[] = [];
  for (let i = 0; i < 50; i++) {
    const a = ((Math.PI * 2 + 0.3) * i) / 49;
    edge.push(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
  }
  night.line(edge, {
    width: 1.2,
    press: 0.52,
    wobble: 0.25,
    rise: 0.05,
    fall: 0.1,
    least: 0.4,
    step: 3,
    at: 0.2,
    lasts: 0.1,
  });
  const seas = cloud(7, [radius * 0.22, radius * 0.1]);
  night.shade(
    (px, py) => {
      const d = Math.hypot(px - x, py - y);
      if (d >= radius - 2) return 0;
      const rimmed = px - x - (py - y) < 0 ? 0.5 * ease(0.72, 1, d / radius) : 0;
      return clamp(0.75 * ease(0.5, 0.72, seas(px, py)) + rimmed);
    },
    {
      angle: -56,
      gap: 3.6,
      above: 0.12,
      span: 0.8,
      most: 0.26,
      width: 1.7,
      box: [x - radius, y - radius, x + radius, y + radius],
      reach: [8, 26],
      when: 0.85,
      bow: 0.5,
    },
  );
  sheet.join(night.hide(hidden));
}

export interface Doorway {
  x: number;
  ground: number;
  width: number;
  height: number;
  /** The opening: how wide and how high. */
  gap: readonly [number, number];
  course: number;
}

/** Where its opening is: its edges, the lower edge of the beams, and how many courses go up to them. */
function openingOf({ x, ground, width, gap: [wide, high], course }: Doorway) {
  const beam = Math.ceil(high / course);
  return {
    left: x + (width - wide) / 2,
    right: x + (width + wide) / 2,
    middle: x + width / 2,
    beam,
    beamY: ground - beam * course,
  };
}

/** A dry stone wall with a doorway in it, and the beams over that. */
export function drawDoorway(sheet: Sheet, door: Doorway): void {
  const { x, ground, width, height, gap, course } = door;
  const random = sheet.random;
  const high = gap[1];
  const { left, right, middle, beam, beamY } = openingOf(door);
  const rows = Math.floor(height / course);
  const time = (z: number) => 0.1 + (0.6 * z) / height;
  const top = new Drift(random, 60);

  const places: Box[] = [];
  const tones: number[] = [];
  const times: number[] = [];
  const put = (place: Box, tone: number, at: number) => {
    places.push(place);
    tones.push(tone);
    times.push(at);
  };
  for (let c = 0; c < rows; c++) {
    const y1 = ground - c * course;
    const y0 = y1 - course;
    const end = x + width + random.uniform(0, 18);
    const at = time(c * course);
    for (let a = x - random.uniform(0, 18) - (c % 2 ? 0 : 4), b = 0; a < end; a = b) {
      b = Math.min(end, a + random.uniform(20, 42));
      const m = (a + b) / 2;
      if (c < beam) {
        // Beside the opening the stones end in a straight, worn edge
        const cutsLeft = a < left && left < b;
        const cutsRight = a < right && right < b;
        if (cutsLeft) {
          const e = left + random.normal(0, 1.6);
          if (e - a > 6) put([a + 0.4, y0 + 0.6, e, y1], 0.3 + random.normal(0, 0.1), at);
        }
        if (cutsRight) {
          const e = right + random.normal(0, 1.6);
          if (b - e > 6) put([e, y0 + 0.6, b - 0.4, y1], 0.24 + random.normal(0, 0.1), at);
        }
        if (cutsLeft || cutsRight || (left <= a && b <= right)) continue;
      } else if (c < beam + 2 && left - 34 < m && m < right + 34) {
        continue;
      }
      const roof = height - 14 * Math.abs(top.at(m)) - 16 * Math.pow(Math.abs(m - middle) / (width / 2), 3);
      if (c >= rows - 2 && roof <= (c + 0.6) * course) continue;
      const dark = (random.next() < 0.08 ? 0.3 : 0) + (m < x + 60 ? 0.18 : 0);
      put([a + 0.4, y0 + 0.6, b - 0.4, y1], clamp(0.2 + random.normal(0, 0.12) + dark), at);
    }
  }
  smallStones(sheet, places, (i) => tones[i], (i) => times[i], { width: 1.25, joint: 0.4 });

  for (const i of [0, 1]) {
    // The beams over it
    slab(
      sheet,
      [left - 34 + i * 5, beamY - (i + 1) * course + 0.5, right + 34 - i * 7, beamY - i * course - 0.5],
      { at: time(high) + 0.02 * i, lasts: 0.03, tone: 0.55, width: 1.5 },
    );
  }
  for (const [edge, press] of [
    [left, 0.86],
    [right, 0.62],
  ]) {
    const path: number[] = [];
    for (let i = 0; i < 14; i++) {
      path.push(edge + random.normal(0, 1), ground + ((beamY - ground) * i) / 13);
    }
    for (let i = 0; i < 12; i += 4) {
      sheet.line(path.slice(2 * i, 2 * (i + 6)), {
        width: 1.7,
        press: press * random.uniform(0.85, 1.1),
        wobble: 0.6,
        fall: 0.2,
        at: time((high * i) / 14),
        lasts: 0.02,
      });
    }
  }

  const stain = cloud(5, [[30, 12], 8]);
  const wallTone: Field = (px, py) => {
    if (py >= ground || py <= ground - height + 10 || px <= x - 6 || px >= x + width + 10) return 0;
    if (px > left && px < right && py > beamY) return 0;
    const beside = px < left && py > beamY ? 0.34 * Math.exp(-(left - px) / 9) : 0;
    return clamp(0.4 * Math.exp(-Math.abs(px - x) / 34) + beside + (stain(px, py) > 0.82 ? 0.34 : 0));
  };
  for (const [angle, above, span, most, gapOf] of [
    [-56, 0.14, 0.7, 0.42, 4],
    [-38, 0.5, 0.5, 0.4, 4.2],
  ]) {
    sheet.shade(wallTone, {
      angle,
      above,
      span,
      most,
      gap: gapOf,
      width: 1.8,
      box: [x - 10, ground - height, x + width + 10, ground],
      reach: [14, 46],
      when: (_px, py) => time(ground - py) + 0.1,
    });
  }
  sheet.guide(x - 70, ground, x + width + 70, ground, { press: 0.55, over: 5, at: 0, lasts: 0.06 });
  sheet.guide(middle, ground - height - 34, middle, ground + 26, {
    press: 0.42,
    twice: 0,
    over: 5,
    at: 0,
    lasts: 0.06,
  });
  sheet.guide(left - 70, beamY, right + 70, beamY, { press: 0.4, twice: 0, over: 5, at: 0, lasts: 0.06 });
  const beside = (from: number, to: number) =>
    meadow(sheet, from, to, Math.round((to - from) / 14), ground + 3, { tall: [7, 20], press: 0.5, when: 0.93 });
  beside(x - 50, left - 6);
  beside(right + 6, x + width + 50);
}

/** The stones that close a doorway. One is missing: that is where the word goes. */
export function drawClosed(sheet: Sheet, door: Doorway): void {
  const { ground, height, gap, course } = door;
  const random = sheet.random;
  const high = gap[1];
  const { left, right, middle, beamY } = openingOf(door);
  const time = (z: number) => (0.6 * z) / height;
  const close = course * 1.18;
  const count = Math.ceil(high / close);
  const missing = Math.floor(count * 0.56);
  const spot: Box = [
    middle - 42,
    Math.max(beamY + 1, ground - (missing + 1) * close) - 3,
    middle + 42,
    ground - missing * close + 3,
  ];
  const inner: Box[] = [];
  const innerTimes: number[] = [];
  for (let c = 0; c < count; c++) {
    const y1 = ground - c * close;
    const y0 = Math.max(beamY + 1, y1 - close);
    if (y1 - y0 < 5) continue;
    for (let a = left + 1.5; a < right - 3; ) {
      let b = Math.min(right - 1.5, a + random.uniform(24, 46));
      if (right - 1.5 - b < 14) b = right - 1.5;
      if (c === missing) {
        if (a < spot[0] && spot[0] < b) b = spot[0] - 0.5;
        if (a >= spot[0] - 1 && a < spot[2] - 1) {
          a = spot[2] + 0.5;
          continue;
        }
      }
      if (b - a > 4) {
        inner.push([a + 0.4, y0 + 0.6, b - 0.4, y1]);
        innerTimes.push(time(c * close) + 0.12);
      }
      a = b;
    }
  }
  smallStones(sheet, inner, () => clamp(0.42 + random.normal(0, 0.14)), (i) => innerTimes[i], {
    ink: 0.92,
    width: 1.2,
    joint: 0.44,
  });
  for (const [angle, above, span, most, gapOf] of [
    [-56, 0.1, 0.7, 0.46, 3.8],
    [-38, 0.46, 0.5, 0.5, 3.9],
  ]) {
    sheet.shade(
      (px, py) => {
        if (px <= left || px >= right || py <= beamY || py >= ground) return 0;
        if (px > spot[0] && px < spot[2] && py > spot[1] && py < spot[3]) return 0;
        return 0.34 + 0.66 * clamp(1 - Math.min(px - left, (py - beamY) * 1.2) / 20);
      },
      {
        angle,
        above,
        span,
        most,
        gap: gapOf,
        width: 1.8,
        box: [left, beamY, right, ground],
        reach: [12, 40],
        when: (_px, py) => time(ground - py) + 0.16,
        bow: 0.8,
      },
    );
  }
  const first = sheet.length;
  const edge = rim(random, [spot[0] + 1, spot[1] + 1, spot[2] - 1, spot[3] - 1]);
  sheet.hatch(outline(edge), {
    angle: -56,
    gap: 3.8,
    press: 0.34,
    width: 1.7,
    inset: 1.5,
    when: 0.95,
    lasts: 0.02,
  });
  sheet.tint(first);
  ring(sheet, edge, { press: 0.95, width: 1.9, at: 0.93, lasts: 0.05 });
  meadow(sheet, left + 6, right - 6, Math.round((right - left) / 14), ground + 3, {
    tall: [7, 20],
    press: 0.5,
    when: 0.93,
  });
}

/** What is seen through the open doorway: the narrow passage. */
export function drawThrough(sheet: Sheet, door: Doorway): void {
  const { ground } = door;
  const { left, right, middle, beamY } = openingOf(door);
  const scale = 0.62;
  sheet.join(makePassage(), { scale, thin: 0.8, x: middle - 200 * scale, y: ground - 578 * scale });
  sheet.hide((x, y) => x < left + 2 || x > right - 2 || y < beamY + 1 || y > ground);
}

/** A stone that has fallen into the grass, turned, with a little shade under it. */
function fallenStone(sheet: Sheet, x: number, y: number, w: number, h: number, turn: number): void {
  const random = sheet.random;
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const put = (points: readonly number[]) => {
    const out: number[] = [];
    for (let i = 0; i < points.length; i += 2) {
      out.push(x + points[i] * c - points[i + 1] * s, y + points[i] * s + points[i + 1] * c);
    }
    return out;
  };
  const edge = put(rim(random, [-w / 2, -h / 2, w / 2, h / 2], 1.5));
  const closed = [...edge, edge[0], edge[1]];
  const m = closed.length / 2;
  const at = 0.8;
  for (let i = 0; i < m - 1; ) {
    const k = random.integer(3, 6);
    const part = closed.slice(2 * i, 2 * (i + k + 1));
    let low = 0;
    for (let p = 1; p < part.length; p += 2) low += part[p];
    low = (low / (part.length / 2) - y) / h;
    sheet.line(part, {
      width: 1.35,
      press: (0.56 + 0.5 * Math.max(0, low)) * random.uniform(0.85, 1.1),
      wobble: 0.35,
      over: 1,
      rise: 0.08,
      fall: 0.16,
      least: 0.4,
      step: 3,
      at,
      lasts: 0.004,
    });
    i += k;
  }
  const face = outline(edge);
  const foot = outline(put([-w, h * 0.1, w, -h * 0.02, w, h, -w, h]));
  sheet.hatch(both(face, foot), {
    angle: -56,
    gap: 3,
    press: 0.46,
    width: 1.3,
    inset: 0.3,
    when: at + 0.004,
    lasts: 0.003,
  });
  if (random.next() < 0.5) {
    sheet.hatch(face, {
      angle: -50,
      gap: 4.6,
      press: 0.22,
      width: 1.4,
      when: at + 0.006,
      lasts: 0.003,
      miss: 0.15,
    });
  }
  let under = -Infinity;
  for (let i = 1; i < edge.length; i += 2) under = Math.max(under, edge[i]);
  for (const i of [0, 1]) {
    const line = under + 1 + i * 1.8;
    sheet.line(
      [x - w * random.uniform(0.5, 0.66), line, x + w * random.uniform(0.2, 0.46), line + random.normal(0, 0.5)],
      { width: 1.5, press: 0.36 - 0.13 * i, wobble: 0.4, at: at + 0.006, lasts: 0.003 },
    );
  }
}

export interface Breach {
  from: number;
  to: number;
  ground: number;
  height: number;
  /** Where the wall has come down. */
  gap: readonly [number, number];
  course: number;
  /** How many stones lie there. */
  fallen: number;
}

/** A dry stone wall that has come down in the middle. What fell lies in the grass. */
export function drawBreach(sheet: Sheet, breach: Breach): void {
  const { from, to, ground, height, gap, course, fallen } = breach;
  const random = sheet.random;
  const middle = (gap[0] + gap[1]) / 2;
  const top = new Drift(random, 60);
  const wave = new Drift(random, 90);
  /** Both ends fade into the paper. */
  const there = (x: number) => ease(0, 78, Math.min(x - from, to - x) + 26 * top.at(x * 1.7 + 900));

  const places: Box[] = [];
  const tones: number[] = [];
  const times: number[] = [];
  const inks: number[] = [];
  const levels: number[] = [];
  const lefts: number[] = [];
  const rights: number[] = [];
  let y = 0;
  for (let c = 0; y < height; c++) {
    const h = course * random.uniform(0.78, 1.24);
    const f = clamp((y - height * 0.05) / (height * 0.95));
    const l = middle + (gap[0] - middle) * Math.pow(f, 0.55) + random.normal(0, 9);
    const r = middle + (gap[1] - middle) * Math.pow(f, 0.8) + random.normal(0, 9);
    levels.push(y + h / 2);
    lefts.push(l);
    rights.push(r);
    for (let a = from - random.uniform(0, 24), b = 0; a < to; a = b) {
      b = a + random.uniform(20, 50) * (random.next() < 0.8 ? 1 : 0.6);
      const m = (a + b) / 2;
      const off = (m - (m < middle ? gap[0] : gap[1])) / 46;
      const roof = height - 26 * Math.abs(top.at(m)) - 40 * Math.exp(-off * off);
      if (y + h * 0.6 >= roof || (y >= height * 0.04 && l < m && m < r)) continue;
      if (there(m) <= 0.1 + 0.34 * random.next()) continue;
      const d = 2.6 * wave.at(m + 30 * c);
      const near = m < middle ? 0.3 * Math.exp(-Math.min(Math.abs(m - l), Math.abs(m - r)) / 40) : 0;
      places.push([a + 0.5, ground - y - h + d + 0.7, b - 0.5, ground - y + d]);
      tones.push(clamp(0.2 + random.normal(0, 0.12) + near + (random.next() < 0.07 ? 0.25 : 0)));
      times.push(0.1 + (0.52 * y) / height);
      inks.push(0.24 + 0.8 * there(m));
    }
    y += h;
  }
  const wall = new Sheet(sheet.length + 5);
  smallStones(wall, places, (i) => tones[i], (i) => times[i], {
    ink: (i) => inks[i],
    width: 1.3,
    joint: 0.42,
  });
  const stain = cloud(8, [[30, 13], 8]);
  const tone: Field = (px, py) => {
    const up = ground - py;
    if (up <= 0 || up >= height - 34) return 0;
    const l = between(up, levels, lefts) - 3;
    const r = between(up, levels, rights) + 3;
    if (px >= l && px <= r) return 0;
    const near = px < l ? 0.6 * Math.exp(-(l - px) / 40) : 0.12 * Math.exp(-(px - r) / 26);
    const low = 0.12 * ease(50, 0, up);
    return clamp((near + 0.42 * ease(0.7, 0.96, stain(px, py)) + low) * there(px));
  };
  for (const [angle, above, span, most, gapOf] of [
    [-56, 0.12, 0.66, 0.42, 3.9],
    [-40, 0.4, 0.5, 0.42, 4],
    [-68, 0.62, 0.4, 0.42, 4.1],
  ]) {
    wall.shade(tone, {
      angle,
      above,
      span,
      most,
      gap: gapOf,
      width: 1.8,
      box: [from, ground - height, to, ground],
      reach: [14, 48],
      when: (_px, py) => 0.16 + (0.5 * (ground - py)) / height,
    });
  }

  // Big stones lie near the gap, smaller ones further out, none on top of another
  const lying: { x: number; y: number; w: number; h: number; turn: number }[] = [];
  for (let tries = 0; lying.length < fallen && tries < 900; tries++) {
    const far = Math.abs(random.normal());
    const x = middle + (gap[1] - gap[0]) * random.normal(0, 0.36);
    const w = clamp(random.normal(40, 11), 15, 62) * (1 - 0.12 * Math.min(far, 2));
    const h = w * random.uniform(0.4, 0.62);
    const at = ground + h * 0.5 + random.uniform(-1, 34);
    const turn = random.normal(0, 0.2) + (random.next() < 0.16 ? 0.35 : 0);
    if (x <= from + 30 || x >= to - 30) continue;
    if (lying.some((o) => Math.abs(x - o.x) <= (w + o.w) * 0.56 && Math.abs(at - o.y) <= (h + o.h) * 0.7)) {
      continue;
    }
    lying.push({ x, y: at, w, h, turn });
  }
  wall.hide((px, py) =>
    lying.some((o) => {
      const dx = px - o.x;
      const dy = py - o.y;
      const c = Math.cos(o.turn);
      const s = Math.sin(o.turn);
      return Math.abs(dx * c + dy * s) < o.w / 2 && Math.abs(dy * c - dx * s) < o.h / 2;
    }),
  );
  sheet.join(wall);
  lying.sort((a, b) => a.y - b.y);
  for (const o of lying) fallenStone(sheet, o.x, o.y, o.w, o.h, o.turn);
  for (let i = 0; i < fallen; i++) {
    const x = middle + random.normal(0, (gap[1] - gap[0]) * 0.5);
    const at = ground + random.uniform(6, 44);
    const a = random.uniform(3, 7);
    sheet.line([x, at, x + a * 0.5, at - a * 0.4, x + a, at, x + a * 0.4, at + a * 0.25, x, at], {
      width: 1,
      press: 0.5,
      wobble: 0.2,
      step: 2,
      at: 0.86,
      lasts: 0.002,
    });
  }
  sheet.guide(from - 10, ground, to + 10, ground, { press: 0.52, over: 5, at: 0, lasts: 0.1 });
  sheet.guide(from + 20, ground - height + 8, to - 20, ground - height + 8, {
    press: 0.4,
    twice: 0,
    over: 5,
    at: 0,
    lasts: 0.1,
  });
  meadow(sheet, from + 20, to - 10, Math.floor((to - from) / 20), () => ground + random.uniform(4, 38), {
    tall: [6, 19],
    press: 0.5,
  });
}
