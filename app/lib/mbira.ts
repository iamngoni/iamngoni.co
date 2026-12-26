//
//  iamngoni.dev
//  mbira.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The keys of a mbira dzavadzimu: how they are tuned, where they lie, and which one a thumb means. B1 to B7 are the deep
 * ones on the left, L1 to L6 lie above them, and R1 to R9 are on the right. In all three groups 1 is nearest to the middle.
 */
import places from "~/pencil/zimbabwe/mbira-places.json";

type Spot = readonly number[];

export interface Key {
  id: string;
  /** The place on the bridge that it shakes around, where a thumb can reach it first, and its end. */
  on: Spot;
  begin: Spot;
  tip: Spot;
  /** How wide its end is. */
  wide: number;
}

export interface Board {
  size: readonly number[];
  /** In the order in which they are laid on the wood. */
  keys: readonly Key[];
}

export const WIDE: Board = places.wide;
/** For a phone: held nearer, so that the keys are wide enough for a thumb. */
export const NARROW: Board = places.narrow;

/** Nyamaropa, the most common tuning: seven notes in an octave, these many half steps above its first one. */
const NYAMAROPA = [0, 2, 4, 5, 7, 9, 10];
/** The deepest key, a G. */
const FIRST = 98;

/** The octave and the note of every key, from https://sympathetic-resonances.org/default/help/mbira */
const TUNED: Readonly<Record<string, readonly [octave: number, note: number]>> = {
  B1: [0, 1],
  B2: [0, 3],
  B3: [0, 4],
  B4: [0, 5],
  B5: [0, 6],
  B6: [0, 7],
  B7: [1, 2],
  L1: [1, 1],
  L2: [1, 5],
  L3: [1, 4],
  L4: [1, 6],
  L5: [1, 7],
  L6: [2, 1],
  R1: [1, 3],
  R2: [2, 1],
  R3: [2, 2],
  R4: [2, 3],
  R5: [2, 4],
  R6: [2, 5],
  R7: [2, 6],
  R8: [2, 7],
  R9: [3, 1],
};

/** How often a key swings in a second. */
export function pitchOf(id: string): number {
  const [octave, note] = TUNED[id];
  return FIRST * 2 ** (octave + NYAMAROPA[note - 1] / 12);
}

/** All keys from the deepest to the highest. */
export const SCALE: readonly string[] = Object.keys(TUNED).sort((a, b) => pitchOf(a) - pitchOf(b));

const byId = (board: Board) => new Map(board.keys.map((key) => [key.id, key]));
const FOUND = new Map([WIDE, NARROW].map((board) => [board, byId(board)]));
export const keyOn = (board: Board, id: string): Key => FOUND.get(board)!.get(id)!;

/**
 * The key that lies at a place, or the nearest one within reach of it. Only the part that can be played counts: what is in
 * front of the bridge, and not below another key.
 */
export function keyAt(board: Board, x: number, y: number, reach = 0): string | undefined {
  let found: string | undefined;
  let nearest = reach;
  for (const { id, begin, tip, wide } of board.keys) {
    const [dx, dy] = [tip[0] - begin[0], tip[1] - begin[1]];
    const long = dx * dx + dy * dy;
    // Its end is round, so the way along its middle stops before it
    const stop = 1 - wide / 2 / Math.sqrt(long);
    const share = Math.max(0, Math.min(stop, ((x - begin[0]) * dx + (y - begin[1]) * dy) / long));
    const away = Math.hypot(x - begin[0] - share * dx, y - begin[1] - share * dy) - wide / 2;
    // Later ones lie on top
    if (away <= Math.max(0, nearest)) {
      found = id;
      nearest = Math.max(0, away);
    }
  }
  return found;
}
