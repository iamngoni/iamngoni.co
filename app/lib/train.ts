//
//  iamngoni.dev
//  train.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The train on the Victoria Falls Bridge: where each vehicle is, and its steam. Measured in metres from the middle of the bridge. */
import { clamp } from "~/pencil/field";
import { steps } from "./steps";

/** How wide the drawing of the bridge is, in its own units. */
export const UNITS = 1440;

/** Where the rails run in the drawing, seen from the left: metres, x, y, and how big a vehicle looks there. From bridge.json. */
const RAIL = [
  [-160, -478.0, 193.2, 1.0036], [-120, -126.9, 196.9, 0.9067], [-80, 191.0, 200.2, 0.8231], [-40, 480.2, 203.3, 0.7506], [0, 744.5, 206.1, 0.6873],
  [40, 987.0, 208.6, 0.6316], [80, 1210.2, 211.0, 0.5825], [120, 1416.4, 213.2, 0.5389], [160, 1607.4, 215.2, 0.5000], [200, 1784.9, 217.0, 0.4651],
] as const;

export interface OnRail {
  x: number;
  y: number;
  size: number;
}

/** The point of the drawing that lies so many metres to the right of the bridge's middle. */
export function onRail(metres: number): OnRail {
  const last = RAIL.length - 2;
  const i = clamp(Math.floor((metres - RAIL[0][0]) / (RAIL[1][0] - RAIL[0][0])), 0, last);
  const [a, b] = [RAIL[i], RAIL[i + 1]];
  const f = (metres - a[0]) / (b[0] - a[0]);
  const between = (n: 1 | 2 | 3) => a[n] + (b[n] - a[n]) * f;
  return { x: between(1), y: between(2), size: between(3) };
}

/** The engine comes in on the right, and goes until most of the coaches are over. */
const FROM = 142;
const WAY = 292;
/** From the middle of the engine to the one of the first coach, and from coach to coach. */
const FIRST = 25.5;
const NEXT = 18.9;
/** The way its wheels take for a quarter of a turn. */
const QUARTER = 1.22;
/** How far it has come on a page on which nothing may move: all coaches are on the bridge, and in the window of a phone. */
export const restIn = (room: number, wide: number) => (wide > room ? 0.5 : 0.6);

/** The engine and its coaches when so much of the way is done, and which drawing shows its wheels. */
export function trainAt(share: number) {
  const at = FROM - WAY * share;
  return {
    at,
    places: [at, ...steps.map((_, i) => at + FIRST + NEXT * i)],
    phase: ((Math.floor((FROM - at) / QUARTER) % 4) + 4) % 4,
  };
}

/**
 * How far a picture that is `wide` is moved in a window with less `room`: the middle of the coaches stays in the middle
 * of that, so the names of all six can be read. There is never a gap at an edge.
 */
export function asideFor(places: readonly number[], room: number, wide: number): number {
  const middle = (onRail(places[1]).x + onRail(places[places.length - 1]).x) / 2;
  return clamp(room / 2 - (middle / UNITS) * wide, Math.min(0, room - wide), 0);
}

/** Its chimney, measured from the middle of the engine, and how high that is. */
const CHIMNEY = -5.6;
const HIGH = 56;
/** There is a new cloud every so many metres. It gets bigger, climbs, and is gone after `GONE` of them. */
const EVERY = 8;
const GONE = 74;

export interface Puff extends OnRail {
  /** How much of it is left, from 0 to 1. */
  left: number;
}

/** The clouds that hang in the air behind an engine. They stay where they were made, so going back takes them in again. */
export function puffs(engine: number, most: number): Puff[] {
  const chimney = engine + CHIMNEY;
  const newest = Math.floor((FROM - chimney) / EVERY);
  const out: Puff[] = Array.from({ length: most }, () => ({ x: 0, y: 0, size: 0, left: 0 }));
  for (let n = Math.max(0, newest - most + 1); n <= newest; n++) {
    const made = FROM - n * EVERY;
    const age = made - chimney;
    const grown = 1 - Math.exp(-age / 26);
    const { x, y, size } = onRail(made + 0.1 * age);
    out[n % most] = {
      x,
      y: y - (HIGH + 78 * grown) * size,
      size: size * (0.2 + 0.95 * grown),
      left: clamp(age / 1.5) * clamp((GONE - age) / 46),
    };
  }
  return out;
}
