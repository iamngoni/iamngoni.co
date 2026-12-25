//
//  iamngoni.dev
//  wall.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The last year as the great wall: every contribution is one stone, in the order in which they were
 * made. It stands in two drawings, at the top of the home page and at its end. This module knows which
 * stones are in which drawing, and which day a stone belongs to; it draws nothing.
 */
import { amount } from "./activity";

/** So many stones stand in the drawing at the top of the home page. */
export const FIRST_STONES = 6115;
/** So many have room in the one at its end before it reaches the edge of the page. */
export const LAST_STONES = 8600;

/** What one drawing shows: the number of its first contribution, and how many there are. */
export interface Part {
  begins: number;
  stones: number;
}

/** The parts of the two drawings. When there are more contributions than stones, the oldest are left out. */
export function partsOf(total: number): [Part, Part] {
  const begins = Math.max(0, total - FIRST_STONES - LAST_STONES);
  const first = Math.min(total - begins, FIRST_STONES);
  return [
    { begins, stones: first },
    { begins: begins + first, stones: total - begins - first },
  ];
}

/** What the page says about the wall. It stays true in a quiet year and in a very busy one. */
export function wallInWords(total: number): string {
  if (total < FIRST_STONES) {
    return `The first ${amount(total)} stones of the great wall are my contributions from the last year, one for each.`;
  }
  const room = FIRST_STONES + LAST_STONES;
  const all =
    total > room ? `. It has room for the newest ${amount(room)} of ${amount(total)}.` : `, ${amount(total)} in all.`;
  return `Every stone in the great wall is one contribution from the last year${all} It starts here and goes on at the end of the page.`;
}

/** The contributions that were made before each day, and all of them at the end. */
export function laidBefore(counts: readonly number[]): number[] {
  const out = [0];
  for (const count of counts) out.push(out[out.length - 1] + count);
  return out;
}

/** The day on which this contribution was made. */
export function dayOfStone(laid: readonly number[], stone: number): number {
  let low = 0;
  let high = laid.length - 2;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (laid[middle] <= stone) low = middle;
    else high = middle - 1;
  }
  return low;
}

/** The first and the last day that have stones in this part. */
export const daysOf = (laid: readonly number[], { begins, stones }: Part): [number, number] => [
  dayOfStone(laid, begins),
  dayOfStone(laid, begins + Math.max(0, stones - 1)),
];

/** The stones of a day in this part of the wall: from the first up to, but not with, the last. */
export function stonesOf(laid: readonly number[], day: number, { begins, stones }: Part): [number, number] {
  const here = (n: number) => Math.min(stones, Math.max(0, n - begins));
  return [here(laid[day]), here(laid[day + 1])];
}

/** "180 contributions, 180 stones". Some of a day's stones may stand in the other drawing. */
export function dayInWords(count: number, here: number): string {
  if (!count) return "No contributions";
  return `${amount(count)} contribution${count > 1 ? "s" : ""}, ${amount(here)} stone${here === 1 ? "" : "s"}${here < count ? " here" : ""}`;
}

/** One of the newest stones, a little below the top of the wall's open end. Without a stone there is none. */
export function newestOf(marks: ArrayLike<number>, stones: number, newest = 60): readonly [number, number] | undefined {
  const last = Math.min(stones, marks.length / 2);
  const found: (readonly [number, number])[] = [];
  for (let i = Math.max(0, last - newest); i < last; i++) found.push([marks[2 * i], marks[2 * i + 1]]);
  found.sort((a, b) => a[1] - b[1]);
  return found[Math.floor(0.22 * found.length)];
}

/** The stone next to a point, or -1 when none is nearer than `reach`. `marks` has x and y of each. */
export function nearest(marks: ArrayLike<number>, x: number, y: number, reach: number): number {
  let best = -1;
  let near = reach * reach;
  for (let i = 0; i + 1 < marks.length; i += 2) {
    const dx = marks[i] - x;
    const dy = marks[i + 1] - y;
    const far = dx * dx + dy * dy;
    if (far < near) {
      near = far;
      best = i / 2;
    }
  }
  return best;
}
