//
//  iamngoni.dev
//  flock.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The cormorants on the drowned trees of Lake Kariba: they leave one after the other, each in its own way. */
import { clamp } from "~/pencil/field";

/** Where one sits, by its feet, and to which side it looks: 1 is right. */
export type Seat = readonly number[];

/** They sit for a moment before the first one goes, and there is some time between two of them. All in seconds. */
const WAITS = 0.7;
const NEXT = 0.3;
const TAKES = 2.5;
/** How many different drawings there are of its wings, and how many of them are shown in a second. */
export const BEATS = 4;
const FAST = 17;

export interface Bird {
  x: number;
  y: number;
  /** The drawing of its wings, or null while it sits. */
  wings: number | null;
  /** 1 or -1: a bird that looks to the left is drawn the other way round. */
  face: number;
  size: number;
  /** How much of it can still be seen. */
  left: number;
}

/** One of the birds after so many seconds. They all fly to the right, over the sun and away. `far` is how wide the lake is. */
export function birdAt([x, y, face]: Seat, number: number, seconds: number, far: number): Bird {
  const age = seconds - WAITS - number * NEXT;
  const way = clamp(age / TAKES);
  if (age <= 0) return { x, y, wings: null, face, size: 1, left: clamp(seconds / 0.35) };
  // It drops from its branch before the wings carry it
  const drop = 16 * Math.sin(Math.PI * clamp(age / 0.5)) * (1 - way);
  return {
    x: x + far * 0.45 * way * (0.55 + 0.45 * way),
    y: y - 15 + drop - 0.36 * 600 * way ** 1.25 - 5 * number * way,
    wings: Math.floor(age * FAST + number) % BEATS,
    face: 1,
    size: 1 - 0.5 * way,
    left: clamp((1 - way) / 0.3),
  };
}

/** After so many seconds all of them are gone. */
export const flown = (birds: number) => WAITS + (birds - 1) * NEXT + TAKES;
