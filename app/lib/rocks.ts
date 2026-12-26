//
//  iamngoni.dev
//  rocks.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The balancing rocks at Epworth, one for each product: how they fall on the pile, and how they wobble when somebody
 * touches them. Lengths are units of their drawing.
 */
import { clamp } from "~/pencil/field";
import drawing from "~/pencil/zimbabwe/rocks-places.json";

export interface Rock {
  /** The product on it. */
  id: string;
  /** The point it rests on and swings around. */
  x: number;
  y: number;
  /** The middle of its name, measured from that point, and how much the name leans. */
  words: number[];
  lean: number;
  /** The number of the rock below it, or -1 for the ground. */
  on: number;
  /** Its outline: x, y, x, y ... */
  shape: number[];
}

export const rocks: readonly Rock[] = drawing.rocks;
export const { width: WIDTH, height: HEIGHT, ground: GROUND, top: TOP } = drawing;

/** How often each of them swings in a second, and how many degrees it gives way. The big ones are slow and hardly move. */
const SWINGS = [[3.1, 0.4], [2.4, 1.1], [1.5, 1.9], [2.2, 3.4], [2.2, 3.4], [1.9, 5], [2.6, 3.6], [2.4, 5], [2.8, 7]] as const;
/** How soon a swing dies away: at 1 it would not swing at all. */
const FADES = 0.13;
/** From how high they fall, how fast they get, and the seconds between two of them. */
const HIGH = 380;
const PULL = 5200;
const EVERY = 0.085;

interface Moving {
  /** How far it is turned out of its rest, in degrees, and how fast that changes in a second. */
  turn: number;
  spin: number;
  /** How far it is above its place, and how fast it goes up. */
  high: number;
  speed: number;
}

/** Where a rock is now: the point it rests on, how it is turned, and how much of it can be seen. */
export interface Lying {
  x: number;
  y: number;
  turn: number;
  seen: number;
}

export class Pile {
  /** So many of them are on the pile or on their way to it. The others are in the air, out of sight. */
  laid = 0;
  private readonly all: Moving[] = rocks.map(() => ({ turn: 0, spin: 0, high: HIGH, speed: 0 }));
  private wait = 0;

  /** Puts that many on the pile at once. */
  lay(many: number): void {
    this.laid = many;
    this.all.forEach((it, i) => Object.assign(it, { turn: 0, spin: 0, speed: 0, high: i < many ? 0 : HIGH }));
  }

  /** Goes on by `passed` seconds, towards a pile of `wanted` rocks. */
  go(passed: number, wanted: number): void {
    this.wait = Math.max(0, this.wait - passed);
    if (wanted !== this.laid && !this.wait) {
      this.laid += Math.sign(wanted - this.laid);
      this.wait = EVERY;
    }
    this.all.forEach((it, i) => {
      const lies = i < this.laid;
      if (lies ? it.high > 0 : it.high < HIGH) {
        it.speed += (lies ? -PULL : PULL) * passed;
        it.high = clamp(it.high + it.speed * passed, 0, HIGH);
        if (it.high === 0) this.lands(i);
        if (it.high === 0 || it.high === HIGH) it.speed = 0;
      }
      swing(it, SWINGS[i][0], passed);
    });
  }

  /** Somebody pushes a rock, to the right (1) or to the left (-1). Those on top of it sway the other way first. */
  touch(i: number, side: number): void {
    this.push(i, side);
    for (let j = i + 1; j < rocks.length; j++) if (carries(i, j)) this.push(j, -0.55 * side);
    for (let j = rocks[i].on; j >= 0; j = rocks[j].on) this.push(j, 0.3 * side);
  }

  get rests(): boolean {
    return this.all.every(({ turn, spin, high }, i) => !turn && !spin && high === (i < this.laid ? 0 : HIGH));
  }

  /** Every rock where it is now. What it lies on carries it along. */
  get places(): Lying[] {
    const places: Lying[] = [];
    rocks.forEach(({ x, y, on }, i) => {
      const { turn, high } = this.all[i];
      const seen = clamp((HIGH - high) / (0.4 * HIGH));
      if (on < 0) {
        places.push({ x, y: y - high, turn, seen });
        return;
      }
      const below = places[on];
      const a = (below.turn * Math.PI) / 180;
      const [dx, dy] = [x - rocks[on].x, y - rocks[on].y];
      places.push({
        x: below.x + dx * Math.cos(a) - dy * Math.sin(a),
        y: below.y + dx * Math.sin(a) + dy * Math.cos(a) - high,
        turn: below.turn + turn,
        seen,
      });
    });
    return places;
  }

  private push(i: number, hard: number): void {
    const [beats, most] = SWINGS[i];
    const full = most * 2 * Math.PI * beats;
    const it = this.all[i];
    if (it.high === 0) it.spin = clamp(it.spin + hard * full, -1.5 * full, 1.5 * full);
  }

  private lands(i: number): void {
    const side = i % 2 ? -1 : 1;
    this.push(i, 0.6 * side);
    for (let j = rocks[i].on; j >= 0; j = rocks[j].on) this.push(j, 0.45 * side);
  }
}

/** Whether a rock stands on another one, or on something that does. */
export function carries(below: number, above: number): boolean {
  for (let i = rocks[above].on; i >= 0; i = rocks[i].on) if (i === below) return true;
  return false;
}

/** A spring that turns it back, for `passed` seconds. The way is worked out as a whole, so slow frames change nothing. */
function swing(it: Moving, beats: number, passed: number): void {
  if (!it.turn && !it.spin) return;
  const w = 2 * Math.PI * beats;
  const z = FADES * w;
  const d = w * Math.sqrt(1 - FADES * FADES);
  const [c, s, left] = [Math.cos(d * passed), Math.sin(d * passed), Math.exp(-z * passed)];
  const { turn, spin } = it;
  it.turn = left * (turn * c + ((spin + z * turn) / d) * s);
  it.spin = left * (spin * c - ((z * spin + w * w * turn) / d) * s);
  if (Math.abs(it.turn) < 0.012 && Math.abs(it.spin) < 0.25) it.turn = it.spin = 0;
}

/** So much of the window lies between the first rock and the last one, when the pile leaves room for that. */
const WAY = 0.3;

/**
 * How many rocks lie on the pile when its ground is `down` pixels below the upper edge of a window that is `room` high.
 * From its heading to the ground it is `high` pixels. The last one falls before the heading comes to the upper edge, so
 * whoever stops there to read finds all of them.
 */
export function wantedAt(down: number, room: number, high: number): number {
  const ends = clamp(high / room + 0.1, 0.66, 0.95);
  const begins = Math.min(1.08, ends + WAY);
  return Math.round(clamp((begins - down / room) / (begins - ends)) * rocks.length);
}
