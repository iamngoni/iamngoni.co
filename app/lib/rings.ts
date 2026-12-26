//
//  iamngoni.dev
//  rings.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Rings on still water: what a drop leaves behind, second by second. */

/** So many rings follow each other, each a little weaker than the one before it. */
const RINGS = 4;
const NEXT = 0.3;
const WEAKER = 0.8;
/** How long one can be seen, in seconds, and how far it gets. */
const LIVES = 2.8;
const REACH = 150;
/** The water is seen from the side, so its rings are not round. */
export const FLAT = 0.34;

export interface Ring {
  /** Half of its width. */
  radius: number;
  /** How much of it is left, from 0 to 1. */
  left: number;
}

/** The rings around a place so many seconds after something fell there. Without any left the water is still again. */
export function ringsAfter(seconds: number): Ring[] {
  const rings: Ring[] = [];
  for (let i = 0; i < RINGS; i++) {
    const age = seconds - i * NEXT;
    if (age <= 0 || age >= LIVES) continue;
    rings.push({ radius: 5 + REACH * (1 - Math.exp(-age / 1.2)), left: WEAKER ** i * (1 - age / LIVES) ** 1.5 });
  }
  return rings;
}

/** After so many seconds nothing of a drop can be seen any more. */
export const GONE = LIVES + (RINGS - 1) * NEXT;
