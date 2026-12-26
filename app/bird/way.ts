//
//  iamngoni.dev
//  way.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Where the bird flies: smooth ways from place to place, measured on the page, and which place comes next. */
import { clamp } from "../pencil/field";

export interface Point {
  x: number;
  y: number;
}

/**
 * Where it can sit. It takes a `low` one, on the ground, only when there is no better one near, and the
 * `best` one, the newest stone, as soon as it sees it. The same goes for what it flies into: the `smoke` over the
 * falls, where it is gone until the page is scrolled back, and the `map`, on which it is so small that a drawing
 * stands in for it.
 */
export interface Place extends Point {
  kind?: "" | "low" | "best" | "smoke" | "map";
  /** Where it has to look when it sits there: 1 to the right, -1 to the left. Its tail is on the other side. */
  faces?: 1 | -1;
}

/** A place, and how fast it is passed, in pixels a second. */
export interface Going extends Point {
  vx: number;
  vy: number;
}

/** One smooth curve. It begins and ends with exactly the speed that is asked for. */
export class Way {
  readonly from: Going;
  readonly to: Going;
  /** How many seconds it takes. */
  readonly lasts: number;

  constructor(from: Going, to: Going, lasts: number) {
    this.from = from;
    this.to = to;
    this.lasts = lasts;
  }

  at(time: number): Going {
    const { from, to, lasts } = this;
    const s = clamp(time / lasts);
    const s2 = s * s;
    const s3 = s2 * s;
    const h = [2 * s3 - 3 * s2 + 1, s3 - 2 * s2 + s, -2 * s3 + 3 * s2, s3 - s2];
    const d = [6 * s2 - 6 * s, 3 * s2 - 4 * s + 1, -6 * s2 + 6 * s, 3 * s2 - 2 * s];
    const put = (k: readonly number[], a: number, va: number, b: number, vb: number) =>
      k[0] * a + k[1] * lasts * va + k[2] * b + k[3] * lasts * vb;
    return {
      x: put(h, from.x, from.vx, to.x, to.vx),
      y: put(h, from.y, from.vy, to.y, to.vy),
      vx: put(d, from.x, from.vx, to.x, to.vx) / lasts,
      vy: put(d, from.y, from.vy, to.y, to.vy) / lasts,
    };
  }
}

/** Below this speed it cannot fly any slower, and it never gets faster than this. */
const SLOW = 250;
const FAST = 2600;

/**
 * The way to a place where it lands. It comes in from the side, a little from below, and gets slow. The page
 * may be scrolled meanwhile (`hurry`, in pixels a second), then the bird is faster as well.
 */
export function wayTo(from: Going, { x, y, faces }: Place, hurry = 0): Way {
  const far = Math.hypot(x - from.x, y - from.y);
  const speed = clamp(SLOW + 0.5 * far + 0.8 * Math.abs(hurry), SLOW, FAST);
  const side = faces ?? (Math.abs(x - from.x) > 24 ? Math.sign(x - from.x) : Math.sign(from.vx) || 1);
  return new Way(from, { x, y, vx: side * 90, vy: -70 }, Math.max(0.5, far / speed));
}

/** What of the page can be seen. `now` is where its top is at this moment, when `top` is only where it is expected to be soon. */
export interface View {
  top: number;
  high: number;
  now?: number;
}

/** Between these shares of the window a place is good to sit on, and it stays there until it is past `KEEPS`. */
const GOOD = [0.17, 0.86] as const;
export const KEEPS = [0.105, 0.93] as const;
/** Here it likes to sit the most: a little above the middle, where nobody reads any more. */
const BEST = 0.4;

/** How far down the window a place is, from 0 to 1. The map holds still in it, wherever the page goes. */
export const shareOf = ({ y, kind }: Place, { top, high, now = top }: View) => (y - (kind === "map" ? now : top)) / high;

/** What it does not sit on, but flies into. */
export const intoOf = (place: Place | null | undefined) => (place?.kind === "smoke" || place?.kind === "map" ? place.kind : undefined);
/** It goes there from wherever it sits, as soon as the page comes to rest. */
export const draws = (place: Place | null | undefined) => place?.kind === "best" || intoOf(place) !== undefined;

/** The best place to sit in a view, by its number, or -1 when there is none. `but` is left out. */
export function bestPlace(places: readonly (Place | null)[], view: View, but = -1): number {
  let best = -1;
  let least = Infinity;
  places.forEach((place, i) => {
    if (!place || i === but) return;
    const share = shareOf(place, view);
    if (share < GOOD[0] || share > GOOD[1]) return;
    const off = Math.abs(share - BEST) + (place.kind === "low" ? 0.3 : draws(place) ? -1 : 0);
    if (off < least) {
      least = off;
      best = i;
    }
  });
  return best;
}

/** The nearest place of all, wherever it is, or -1 when the page has none. */
export function nearestTo(places: readonly (Point | null)[], from: Point): number {
  const far = places.map((place) => (place ? Math.hypot(place.x - from.x, place.y - from.y) : Infinity));
  const least = Math.min(...far);
  return least < Infinity ? far.indexOf(least) : -1;
}

/** Where it circles when there is nothing to sit on: from one side of the window to the other. */
export function inTheAir({ top, high }: View, wide: number, from: number): Point {
  return { x: wide * (from > wide / 2 ? 0.24 : 0.76), y: top + high * (from > wide / 2 ? 0.3 : 0.36) };
}
