//
//  iamngoni.dev
//  lily.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * How the flame lily at the foot of a page opens. First a narrow bud hangs from its stem. Then the petals sweep out and
 * up, one after the other, until they stand above it like flames, and the stamens spread out below them.
 */
import { clamp } from "~/pencil/field";
import places from "~/pencil/zimbabwe/lily-places.json";

/** One petal or stamen. Angles are measured from straight down, where the bud hangs. */
export interface Part {
  sheet: string;
  /** The direction of its middle line in the drawing, in degrees, and the side it goes to. */
  axis: number;
  side: 1 | -1;
  /** How far from straight down it ends in the drawing, in radians. */
  away: number;
  /**
   * How much of its way goes to the side. The rest goes towards whoever looks at it, or away, so it gets shorter
   * in between. `end` is how far it really turns.
   */
  spread: number;
  end: number;
}

/** Where a part is just now: turned back by so many degrees, and so long and wide beside what it will be. */
export interface Held {
  turn: number;
  long: number;
  wide: number;
  seen: boolean;
}

const DEGREES = 180 / Math.PI;

/** The parts whose ends are known, measured from the heart of the flower: x to the right, y down. */
export const partsOf = (kind: string, ends: readonly (readonly number[])[]): Part[] =>
  ends.map(([x, y], i) => {
    const away = Math.atan2(Math.abs(x), y);
    const spread = Math.min(1, 0.05 + 1.6 * Math.sin(away));
    return {
      sheet: `${kind}${i}`,
      axis: Math.atan2(y, x) * DEGREES,
      side: x < 0 ? -1 : 1,
      away,
      spread,
      end: Math.atan2(Math.sin(away) / spread, Math.cos(away)),
    };
  });

export const petals = partsOf("petal", places.petals);
export const stamens = partsOf("stamen", places.stamens);

/** The bud: how far its petals stand apart, in radians, and how long and wide they are in it. */
const BUD = { apart: 0.15, long: 0.7, wide: 0.46 };
/** Seconds: the bud grows, then the parts begin one after the other and take so long. */
const GROWS = 0.45;
const PETALS = { from: 0.38, each: 0.09, lasts: 1.15 };
const STAMENS = { from: 0.95, each: 0.05, lasts: 0.85 };
/** Which petal goes first. Neighbours never go together. */
const TURNS = [2, 5, 0, 3, 1, 4];
const ends = ({ from, each, lasts }: typeof PETALS, parts: number) => from + each * (parts - 1) + lasts;
/** After so many seconds nothing moves any more. A little is added, because sums of such numbers are not exact. */
export const OPEN = Math.max(ends(PETALS, petals.length), ends(STAMENS, stamens.length)) + 0.01;

const slows = (t: number) => 1 - (1 - t) ** 3;
/** Goes a little too far and comes back. */
const springs = (t: number) => 1 + 1.95 * (t - 1) ** 3 + 0.95 * (t - 1) ** 2;

/** One part when it has gone so much of its way: 0 in the bud, 1 in the open flower. */
export function heldAt({ side, away, spread, end }: Part, share: number): Held {
  const at = BUD.apart + (end - BUD.apart) * share;
  const [out, down] = [Math.sin(at) * spread, Math.cos(at)];
  const grown = Math.min(1, share);
  return {
    turn: side * (away - Math.atan2(out, down)) * DEGREES,
    long: (Math.hypot(out, down) / Math.hypot(Math.sin(end) * spread, Math.cos(end))) * (BUD.long + (1 - BUD.long) * grown),
    wide: BUD.wide + (1 - BUD.wide) * grown,
    seen: true,
  };
}

const OPENED: Held = { turn: 0, long: 1, wide: 1, seen: true };

/** The whole flower so many seconds after the bud began to grow. */
export function bloomAt(seconds: number): { bud: number; heart: number; petals: Held[]; stamens: Held[] } {
  const share = ({ from, each, lasts }: typeof PETALS, turn: number) => clamp((seconds - from - each * turn) / lasts);
  const held = (part: Part, t: number) => (t < 1 ? heldAt(part, springs(t)) : OPENED);
  const heart = share(STAMENS, 0);
  return {
    bud: slows(clamp(seconds / GROWS)),
    heart: heart < 1 ? springs(heart) : 1,
    petals: petals.map((part, i) => held(part, share(PETALS, TURNS[i]))),
    // They are hidden in the bud until the petals have left
    stamens: stamens.map((part, i) => {
      const t = share(STAMENS, i);
      return { ...held(part, t), seen: t > 0 };
    }),
  };
}
