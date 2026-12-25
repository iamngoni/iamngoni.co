//
//  iamngoni.dev
//  sheet.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The hand that holds the pencil. A sheet keeps every stroke in units of the page, with the moment
 * it is drawn, so the same strokes make both the moving and the finished picture.
 * It knows nothing about the browser: it runs in the worker, on the main thread and in tests.
 */
import { clamp, type Field } from "./field";
import { Random } from "./random";
import { type Box, type Shape } from "./shape";

/** Graphite for what is there. */
export const GREY = 0;
/** Light blue for guide lines, for what can be pressed, and for what comes next. */
export const BLUE = 1;
export type Lead = typeof GREY | typeof BLUE;

type When = number | ((x: number, y: number) => number);

export interface LineStyle {
  /** Full width of the stroke. */
  width?: number;
  /** How hard the pencil presses, from 0 to 1. */
  press?: number;
  lead?: Lead;
  /** How far the hand drifts from the line. */
  wobble?: number;
  /** The share of the stroke in which the pressure comes up, and the share in which it goes away. */
  rise?: number;
  fall?: number;
  /** The pressure at the very start, as a share of the full one. */
  least?: number;
  /** How far it may run past both of its ends. */
  over?: number;
  /** How far its middle bends to one side. */
  bow?: number;
  /** The distance between two points of the stroke. */
  step?: number;
  /** When it begins and how long it takes, both as shares of the whole drawing. */
  at?: number;
  lasts?: number;
  /** How much the pressure changes along the way. */
  vary?: number;
}

export interface GuideStyle extends LineStyle {
  /** How likely it is that the guide line is drawn a second time. */
  twice?: number;
}

export interface ShadeStyle {
  /** Direction of the strokes in degrees. */
  angle: number;
  /** Where the hand goes: left, top, right, bottom. */
  box: Box;
  gap?: number;
  /** Paper with a tone below this stays white. */
  above?: number;
  /** From `above` to `above + span` the strokes get as dark as they can. */
  span?: number;
  most?: number;
  width?: number;
  /** Shortest and longest stroke. */
  reach?: readonly [number, number];
  when?: When;
  lasts?: number;
  wobble?: number;
  bow?: number;
  lead?: Lead;
}

export interface HatchStyle {
  angle?: number;
  gap?: number;
  press?: number;
  width?: number;
  /** How far the strokes stop before the edge. */
  inset?: number;
  when?: When;
  lasts?: number;
  /** The share of strokes that the hand leaves out. */
  miss?: number;
  vary?: number;
  bow?: number;
  lead?: Lead;
}

export interface Placement {
  x?: number;
  y?: number;
  /** How big it becomes, and how high if that is different. */
  scale?: number;
  scaleY?: number;
  /** How thick its lines become. A drawing made smaller keeps its lines a little thicker than that. */
  thin?: number;
  /** The part of the time in which it is drawn. */
  start?: number;
  length?: number;
  /** Strokes that get shorter than this are left out. */
  shortest?: number;
  /** Strokes that end up completely outside of this box are left out. */
  within?: Box;
}

/** Strokes in the order they are drawn, packed for the graphics card. */
export interface PackedStrokes {
  /** 16 bytes a point: x, y and time as floats, then half width, pressure, lead and place in the stroke. */
  points: ArrayBuffer;
  pointCount: number;
  /** The first point of every stroke, and one more entry for the end. */
  first: Uint32Array;
  /** When each stroke begins. */
  starts: Float32Array;
  /** When the last of the strokes up to this one ends. */
  reach: Float32Array;
  /** The box around every stroke, its thickness included: left, top, right, bottom. */
  boxes: Float32Array;
}

/** Bytes for one point in `PackedStrokes.points`. */
export const POINT_BYTES = 16;
/** Half widths are kept in steps of 1/64. */
export const WIDTH_STEPS = 64;
/** Marks the first and the last point of a stroke. */
export const FIRST = 1;
export const LAST = 2;

const TURN = Math.PI * 2;
const moment = (when: When | undefined, fallback: number, x: number, y: number) =>
  when === undefined ? fallback : typeof when === "number" ? when : when(x, y);

let scratch = new Float64Array(4096);
/** Room for `n` numbers in each of five rows, used while one stroke is made. */
function room(n: number): Float64Array {
  if (scratch.length < n * 5) scratch = new Float64Array(n * 10);
  return scratch;
}

/** Whether any part of a stroke can be seen in a box after it has been moved to its place. */
function touches(
  data: Float32Array,
  from: number,
  to: number,
  scale: number,
  scaleY: number,
  x: number,
  y: number,
  [x0, y0, x1, y1]: Box,
): boolean {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (let k = from; k < to; k++) {
    left = Math.min(left, data[4 * k]);
    right = Math.max(right, data[4 * k]);
    top = Math.min(top, data[4 * k + 1]);
    bottom = Math.max(bottom, data[4 * k + 1]);
  }
  return left * scale + x < x1 && right * scale + x > x0 && top * scaleY + y < y1 && bottom * scaleY + y > y0;
}

export class Sheet {
  readonly random: Random;
  /** The moment and the duration of strokes that do not say so themselves. */
  at = 0;
  lasts = 0;
  /** x, y, half width and pressure of every point. */
  private data = new Float32Array(16384);
  private used = 0;
  private readonly offsets: number[] = [];
  private readonly leads: Lead[] = [];
  private readonly from: number[] = [];
  private readonly to: number[] = [];

  constructor(seed = 1) {
    this.random = new Random(seed);
  }

  /** How many strokes there are. */
  get length(): number {
    return this.offsets.length;
  }

  get pointCount(): number {
    return this.used / 4;
  }

  private make(points: number): number {
    const need = this.used + points * 4;
    if (need > this.data.length) {
      const bigger = new Float32Array(Math.max(need, this.data.length * 2));
      bigger.set(this.data.subarray(0, this.used));
      this.data = bigger;
    }
    const at = this.used;
    this.used = need;
    return at;
  }

  private begin(lead: Lead, at: number, lasts: number): void {
    this.offsets.push(this.used / 4);
    this.leads.push(lead);
    this.from.push(at);
    this.to.push(at + lasts);
  }

  private end(stroke: number): number {
    return stroke + 1 < this.offsets.length ? this.offsets[stroke + 1] : this.used / 4;
  }

  /** One stroke along some points (x, y, x, y ...), with the small mistakes of a hand. */
  line(path: ArrayLike<number>, style: LineStyle = {}): void {
    const {
      width = 1.3,
      press = 0.55,
      lead = GREY,
      wobble = 0.5,
      rise = 0.1,
      fall = 0.3,
      least = 0.25,
      over = 0,
      bow = 0,
      step = 5,
      at = this.at,
      lasts = this.lasts,
      vary = 0.14,
    } = style;
    const random = this.random;
    const m = path.length >> 1;
    if (m < 2) return;

    let startX = path[0];
    let startY = path[1];
    let endX = path[2 * m - 2];
    let endY = path[2 * m - 1];
    if (over) {
      const ax = startX - path[2];
      const ay = startY - path[3];
      const bx = endX - path[2 * m - 4];
      const by = endY - path[2 * m - 3];
      const a = (over * random.uniform(0.3, 1)) / (Math.hypot(ax, ay) || 1);
      const b = (over * random.uniform(0.3, 1)) / (Math.hypot(bx, by) || 1);
      startX += ax * a;
      startY += ay * a;
      endX += bx * b;
      endY += by * b;
    }

    let length = 0;
    let px = startX;
    let py = startY;
    for (let i = 1; i < m; i++) {
      const x = i === m - 1 ? endX : path[2 * i];
      const y = i === m - 1 ? endY : path[2 * i + 1];
      length += Math.hypot(x - px, y - py);
      px = x;
      py = y;
    }
    if (length < 0.3) return;

    const n = Math.max(3, Math.floor(length / step) + 2);
    const work = room(n);
    // Points at even distances along the path
    let i = 0;
    let walked = 0;
    let segment = 0;
    let sx = startX;
    let sy = startY;
    let ex = m === 2 ? endX : path[2];
    let ey = m === 2 ? endY : path[3];
    let size = Math.hypot(ex - sx, ey - sy);
    for (; i < n; i++) {
      const s = (length * i) / (n - 1);
      while (segment < m - 2 && walked + size < s) {
        walked += size;
        segment += 1;
        sx = ex;
        sy = ey;
        ex = segment === m - 2 ? endX : path[2 * segment + 2];
        ey = segment === m - 2 ? endY : path[2 * segment + 3];
        size = Math.hypot(ex - sx, ey - sy);
      }
      const f = size > 0 ? Math.min(1, (s - walked) / size) : 0;
      work[i] = sx + (ex - sx) * f;
      work[n + i] = sy + (ey - sy) * f;
    }

    // A slow drift and a small tremble, for the way and for the pressure
    const f1 = random.uniform(0.7, 1.4) * 0.02 * TURN;
    const f2 = random.uniform(0.7, 1.4) * 0.062 * TURN;
    const f3 = random.uniform(0.7, 1.4) * 0.19 * TURN;
    const h1 = random.uniform(0, TURN);
    const h2 = random.uniform(0, TURN);
    const h3 = random.uniform(0, TURN);
    const g1 = random.uniform(0.7, 1.4) * 0.014 * TURN;
    const g2 = random.uniform(0.7, 1.4) * 0.0434 * TURN;
    const g3 = random.uniform(0.7, 1.4) * 0.133 * TURN;
    const k1 = random.uniform(0, TURN);
    const k2 = random.uniform(0, TURN);
    const k3 = random.uniform(0, TURN);

    this.begin(lead, at, lasts);
    let out = this.make(n);
    const data = this.data;
    for (i = 0; i < n; i++) {
      const a = i > 0 ? i - 1 : 0;
      const b = i < n - 1 ? i + 1 : n - 1;
      const tx = work[b] - work[a];
      const ty = work[n + b] - work[n + a];
      const k = Math.hypot(tx, ty) + 1e-9;
      const t = i / (n - 1);
      const s = length * t;
      const drift =
        wobble *
          (Math.sin(f1 * s + h1) * 0.62 + Math.sin(f2 * s + h2) * 0.3 + Math.sin(f3 * s + h3) * 0.12) +
        4 * bow * t * (1 - t);
      let force = Math.min(
        1,
        least + ((1 - least) * t) / Math.max(rise, 1e-6),
        least * 0.6 + ((1 - least * 0.6) * (1 - t)) / Math.max(fall, 1e-6),
      );
      force *=
        1 +
        vary *
          (Math.sin(g1 * s + k1) * 0.62 + Math.sin(g2 * s + k2) * 0.3 + Math.sin(g3 * s + k3) * 0.12);
      data[out] = work[i] - (ty / k) * drift;
      data[out + 1] = work[n + i] + (tx / k) * drift;
      data[out + 2] = width * (0.39 + 0.11 * force);
      data[out + 3] = clamp(press * force);
      out += 4;
    }
  }

  /** A light blue guide line, often drawn a second time next to the first. */
  guide(x0: number, y0: number, x1: number, y1: number, style: GuideStyle = {}): void {
    const { twice = 0.5, press = 0.62, over = 14, ...rest } = style;
    const random = this.random;
    this.line([x0, y0, x1, y1], {
      width: 1.45,
      wobble: 0.7,
      rise: 0.04,
      fall: 0.1,
      least: 0.35,
      ...rest,
      press,
      over,
      lead: BLUE,
    });
    if (random.next() < twice) {
      const o = () => random.normal(0, 1.1);
      this.line([x0 + o(), y0 + o(), x1 + o(), y1 + o()], {
        width: 1.45,
        ...rest,
        wobble: 0.9,
        rise: 0.08,
        fall: 0.2,
        least: 0.3,
        press: press * 0.6,
        over: over * 1.4,
        lead: BLUE,
      });
    }
  }

  /** Rows of slanting strokes wherever `tone` is darker than `above`. Darker places are pressed harder. */
  shade(tone: Field, style: ShadeStyle): void {
    const {
      angle,
      box,
      gap = 4.2,
      above = 0.2,
      span = 0.5,
      most = 0.5,
      width = 2.2,
      reach = [26, 74],
      when,
      lasts = 0.004,
      wobble = 0.55,
      bow = 1.6,
      lead = GREY,
    } = style;
    const random = this.random;
    const [x0, y0, x1, y1] = box;
    const a = (angle * Math.PI) / 180;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const radius = Math.hypot(x1 - x0, y1 - y0) / 2;
    const push: number[] = [];

    for (let row = -radius + gap * random.uniform(0.62, 1.42); row < radius; row += gap * random.uniform(0.62, 1.42)) {
      const turn = (random.normal(0, 1.6) * Math.PI) / 180;
      const dx = ux * Math.cos(turn) - uy * Math.sin(turn);
      const dy = uy * Math.cos(turn) + ux * Math.sin(turn);
      const ox = cx - uy * row;
      const oy = cy + ux * row;
      // The part of this row that lies in the box
      let from = -radius;
      let to = radius;
      if (Math.abs(dx) > 1e-9) {
        from = Math.max(from, Math.min((x0 - ox) / dx, (x1 - ox) / dx));
        to = Math.min(to, Math.max((x0 - ox) / dx, (x1 - ox) / dx));
      }
      if (Math.abs(dy) > 1e-9) {
        from = Math.max(from, Math.min((y0 - oy) / dy, (y1 - oy) / dy));
        to = Math.min(to, Math.max((y0 - oy) / dy, (y1 - oy) / dy));
      }
      from += random.uniform(0, 3);
      const count = Math.floor((to - from) / 3) + 1;
      if (count < 3) continue;

      push.length = 0;
      for (let i = 0; i < count; i++) {
        const s = from + i * 3;
        push.push(clamp((tone(ox + dx * s, oy + dy * s) - above) / span));
      }

      let i = 0;
      while (i < count) {
        if (push[i] <= 0) {
          i += 1;
          continue;
        }
        const most_ = Math.floor(random.uniform(reach[0], reach[1]) / 3);
        let j = i;
        while (j < count && j - i < most_ && push[j] > 0) j += 1;
        const n = j - i;
        if (n >= 3) {
          const bend = random.normal(0, bow) * 4;
          const force = most * random.uniform(0.8, 1.12);
          const f1 = random.uniform(0.7, 1.4) * 0.02 * TURN;
          const f2 = random.uniform(0.7, 1.4) * 0.062 * TURN;
          const h1 = random.uniform(0, TURN);
          const h2 = random.uniform(0, TURN);
          const half = i + (n >> 1);
          const mx = ox + dx * (from + half * 3);
          const my = oy + dy * (from + half * 3);
          this.begin(lead, moment(when, this.at, mx, my), lasts);
          let out = this.make(n);
          const data = this.data;
          for (let k = 0; k < n; k++) {
            const t = k / (n - 1);
            const s = from + (i + k) * 3;
            const side =
              bend * t * (1 - t) +
              wobble * (Math.sin(f1 * k * 3 + h1) * 0.68 + Math.sin(f2 * k * 3 + h2) * 0.32);
            const dark = push[i + k];
            const edge = Math.min(1, 0.35 + t / 0.1, 0.12 + (1 - t) / 0.3);
            data[out] = ox + dx * s - uy * side;
            data[out + 1] = oy + dy * s + ux * side;
            data[out + 2] = width * (0.4 + 0.2 * dark);
            data[out + 3] = clamp(force * (0.3 + 0.7 * dark) * edge);
            out += 4;
          }
          i = j - (random.next() < 0.3 ? 1 : 0);
        } else {
          i = j + 1;
        }
        if (random.next() < 0.25) i += random.integer(1, 3);
      }
    }
  }

  /** Fills a shape with slanting strokes that stop just inside its edge. */
  hatch(shape: Shape, style: HatchStyle = {}): void {
    const {
      angle = -52,
      gap = 4,
      press = 0.4,
      width = 1.7,
      inset = 0.8,
      when,
      lasts = 0.01,
      miss = 0.02,
      vary = 0.2,
      bow = 0.6,
      lead = GREY,
    } = style;
    const random = this.random;
    const [x0, y0, x1, y1] = shape.bounds;
    if (!(x1 > x0 && y1 > y0)) return;
    const a = (angle * Math.PI) / 180;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    // The shape seen along the strokes
    let low = Infinity;
    let high = -Infinity;
    let near = Infinity;
    let far = -Infinity;
    for (const [x, y] of [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ]) {
      low = Math.min(low, -x * uy + y * ux);
      high = Math.max(high, -x * uy + y * ux);
      near = Math.min(near, x * ux + y * uy);
      far = Math.max(far, x * ux + y * uy);
    }
    const middle = (near + far) / 2;

    for (let row = low + inset + gap * random.uniform(0.2, 0.8); row < high - inset; row += gap * random.uniform(0.66, 1.36)) {
      const tilt = random.normal(0, 0.02);
      const k = 1 / Math.hypot(1, tilt);
      const dx = (ux - uy * tilt) * k;
      const dy = (uy + ux * tilt) * k;
      const ox = ux * middle - uy * row;
      const oy = uy * middle + ux * row;
      const cuts = shape.cut(ox, oy, dx, dy);
      for (let c = 0; c + 1 < cuts.length; c += 2) {
        const from = cuts[c] + inset * 1.15;
        const to = cuts[c + 1] - inset * 1.15;
        if (to - from < 1.6 || random.next() < miss) continue;
        const s = from + random.normal(0, 0.5);
        const e = to + random.normal(0, 0.5);
        const mx = ox + (dx * (s + e)) / 2;
        const my = oy + (dy * (s + e)) / 2;
        this.line([ox + dx * s, oy + dy * s, ox + dx * e, oy + dy * e], {
          width,
          press: press * random.uniform(1 - vary, 1 + vary),
          wobble: 0.3,
          rise: 0.1,
          fall: 0.28,
          bow: random.normal(0, bow),
          at: moment(when, this.at, mx, my),
          lasts,
          lead,
        });
      }
    }
  }

  /** Every stroke since the `from`th one changes its pencil. */
  tint(from: number, lead: Lead = BLUE): void {
    for (let i = from; i < this.leads.length; i++) this.leads[i] = lead;
  }

  /** Leaves out whatever runs behind something: the parts of strokes where `covered` says yes. */
  hide(covered: (x: number, y: number) => boolean, since = 0): this {
    const old = this.data.subarray(0, this.used).slice();
    const count = this.length;
    const offsets = this.offsets.slice(since);
    offsets.push(this.used / 4);
    const leads = this.leads.slice(since);
    const from = this.from.slice(since);
    const to = this.to.slice(since);
    if (count === since) return this;

    this.used = offsets[0] * 4;
    this.offsets.length = since;
    this.leads.length = since;
    this.from.length = since;
    this.to.length = since;
    for (let s = 0; s < leads.length; s++) {
      const a = offsets[s];
      const b = offsets[s + 1];
      const span = Math.max(1, b - a - 1);
      let i = a;
      while (i < b) {
        while (i < b && covered(old[4 * i], old[4 * i + 1])) i += 1;
        let j = i;
        while (j < b && !covered(old[4 * j], old[4 * j + 1])) j += 1;
        if (j - i >= 2) {
          const start = from[s] + ((to[s] - from[s]) * (i - a)) / span;
          const stop = from[s] + ((to[s] - from[s]) * (j - 1 - a)) / span;
          this.begin(leads[s], start, stop - start);
          const at = this.make(j - i);
          this.data.set(old.subarray(4 * i, 4 * j), at);
        }
        i = j;
      }
    }
    return this;
  }

  /** Keeps only the strokes for which `keep` says yes. It gets the middle of each and its lead. */
  sift(keep: (x: number, y: number, lead: Lead, index: number) => boolean): this {
    const other = new Sheet(1);
    for (let i = 0; i < this.length; i++) {
      const a = this.offsets[i];
      const b = this.end(i);
      const middle = a + ((b - a) >> 1);
      if (!keep(this.data[4 * middle], this.data[4 * middle + 1], this.leads[i], i)) continue;
      other.begin(this.leads[i], this.from[i], this.to[i] - this.from[i]);
      const at = other.make(b - a);
      other.data.set(this.data.subarray(4 * a, 4 * b), at);
    }
    this.data = other.data;
    this.used = other.used;
    this.offsets.length = 0;
    this.leads.length = 0;
    this.from.length = 0;
    this.to.length = 0;
    for (let i = 0; i < other.length; i++) {
      this.offsets.push(other.offsets[i]);
      this.leads.push(other.leads[i]);
      this.from.push(other.from[i]);
      this.to.push(other.to[i]);
    }
    return this;
  }

  /** The points of one stroke as x, y, half width and pressure. */
  stroke(index: number): Float32Array {
    return this.data.subarray(this.offsets[index] * 4, this.end(index) * 4);
  }

  /** Takes over a stroke whose points are known already, as the hand-made drawings have them. */
  add(points: ArrayLike<number>, lead: Lead, at: number, lasts: number): void {
    this.begin(lead, at, lasts);
    const start = this.make(points.length >> 2);
    this.data.set(points, start);
  }

  /** Takes over another drawing: moved to its place, as big as wanted, in a part of this one's time. */
  join(other: Sheet, place: Placement = {}): this {
    const {
      x = 0,
      y = 0,
      scale = 1,
      scaleY = scale,
      thin = Math.sqrt(scale),
      start = 0,
      length = 1,
      shortest = scale === 1 ? 0 : 1.1,
      within,
    } = place;
    for (let i = 0; i < other.length; i++) {
      const a = other.offsets[i];
      const b = other.end(i);
      if (within && !touches(other.data, a, b, scale, scaleY, x, y, within)) continue;
      if (shortest && b - a > 1) {
        let way = 0;
        for (let k = a + 1; k < b && way < shortest; k++) {
          way += Math.hypot(
            (other.data[4 * k] - other.data[4 * k - 4]) * scale,
            (other.data[4 * k + 1] - other.data[4 * k - 3]) * scaleY,
          );
        }
        if (way < shortest) continue;
      }
      this.begin(other.leads[i], start + other.from[i] * length, (other.to[i] - other.from[i]) * length);
      let out = this.make(b - a);
      for (let k = a; k < b; k++) {
        this.data[out] = other.data[4 * k] * scale + x;
        this.data[out + 1] = other.data[4 * k + 1] * scaleY + y;
        this.data[out + 2] = other.data[4 * k + 2] * thin;
        this.data[out + 3] = other.data[4 * k + 3];
        out += 4;
      }
    }
    return this;
  }

  /** All strokes in the order of their beginning, ready for the graphics card. */
  pack(): PackedStrokes {
    const count = this.length;
    const order = new Uint32Array(count);
    for (let i = 0; i < count; i++) order[i] = i;
    order.sort((a, b) => this.from[a] - this.from[b] || a - b);

    const pointCount = this.pointCount;
    // One empty point before and two after: every piece of a stroke also looks at its neighbours.
    const points = new ArrayBuffer((pointCount + 3) * POINT_BYTES);
    const floats = new Float32Array(points);
    const bytes = new Uint8Array(points);
    const first = new Uint32Array(count + 1);
    const starts = new Float32Array(count);
    const reach = new Float32Array(count);
    const boxes = new Float32Array(count * 4);
    let at = 1;
    let latest = -Infinity;
    for (let n = 0; n < count; n++) {
      const i = order[n];
      const a = this.offsets[i];
      const b = this.end(i);
      const start = this.from[i];
      const lasts = this.to[i] - start;
      first[n] = at - 1;
      starts[n] = start;
      latest = Math.max(latest, this.to[i]);
      reach[n] = latest;
      let left = Infinity;
      let top = Infinity;
      let right = -Infinity;
      let bottom = -Infinity;
      for (let k = a; k < b; k++) {
        const x = this.data[4 * k];
        const y = this.data[4 * k + 1];
        const half = this.data[4 * k + 2];
        left = Math.min(left, x - half);
        top = Math.min(top, y - half);
        right = Math.max(right, x + half);
        bottom = Math.max(bottom, y + half);
        floats[4 * at] = x;
        floats[4 * at + 1] = y;
        floats[4 * at + 2] = start + (b - a > 1 ? (lasts * (k - a)) / (b - a - 1) : 0);
        const byte = at * POINT_BYTES + 12;
        bytes[byte] = Math.min(255, Math.max(1, Math.round(half * WIDTH_STEPS)));
        bytes[byte + 1] = Math.round(clamp(this.data[4 * k + 3]) * 255);
        bytes[byte + 2] = this.leads[i] === BLUE ? 255 : 0;
        bytes[byte + 3] = (k === a ? FIRST : 0) | (k === b - 1 ? LAST : 0);
        at += 1;
      }
      boxes.set([left, top, right, bottom], 4 * n);
    }
    first[count] = at - 1;
    return { points, pointCount, first, starts, reach, boxes };
  }
}
