//
//  iamngoni.dev
//  map.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The map of Zimbabwe: which part of the site each place opens, and the way of the bird across it. In units of the drawing. */
import { clamp } from "~/pencil/field";
import drawing from "~/pencil/zimbabwe/map-places.json";

export const { width: WIDTH, height: HEIGHT } = drawing;

/** Where a name stands: a point, which side of the words lies there, and whether they are above, beside or below it. */
export type Words = readonly [x: number, y: number, side: "left" | "middle" | "right", way: "above" | "beside" | "below"];

export interface Spot {
  name: keyof typeof drawing.places;
  /** What it opens. */
  says: string;
  /** The box around its small drawing: left, top, right, bottom. */
  box: readonly [number, number, number, number];
  words: Words;
  /** The same below 1340 pixels, where the words are too big for the map, if it has to be another place there. */
  small?: Words;
}

export const spots: readonly Spot[] = [
  { name: "Great Zimbabwe", says: "Experience", box: [1310, 1012, 1570, 1182], words: [1412, 1004, "middle", "above"] },
  { name: "Matobo", says: "Writing", box: [792, 1062, 1106, 1234], words: [1122, 1168, "left", "beside"], small: [1108, 1168, "left", "beside"] },
  { name: "Epworth", says: "Nine products", box: [1346, 520, 1560, 704], words: [1462, 512, "middle", "above"] },
  { name: "Chinhoyi", says: "Intrusive Thoughts", box: [1110, 502, 1344, 632], words: [1192, 636, "middle", "below"], small: [1160, 636, "middle", "below"] },
  { name: "Mana Pools", says: "A wrong turn", box: [994, 76, 1232, 312], words: [1252, 128, "left", "beside"] },
  { name: "Kariba", says: "The newest poem", box: [782, 392, 960, 548], words: [764, 440, "right", "beside"], small: [764, 366, "right", "beside"] },
  { name: "Baobabs", says: "Code", box: [706, 634, 906, 812], words: [928, 784, "left", "beside"], small: [722, 790, "right", "below"] },
  { name: "Victoria Falls", says: "Write to me", box: [318, 606, 590, 780], words: [336, 598, "left", "above"] },
];

const way = drawing.way;
/** How long the way is from its beginning to each of its points. */
const lengths = way.reduce<number[]>((sums, _, i) => {
  if (i % 2) return sums;
  const before = sums.at(-1);
  sums.push(before === undefined ? 0 : before + Math.hypot(way[i] - way[i - 2], way[i + 1] - way[i - 1]));
  return sums;
}, []);
const LENGTH = lengths.at(-1)!;
/** The way it takes for one beat of its wings, and in how many drawings that is. */
const BEAT = 64;
export const BEATS = 4;

export interface OnWay {
  x: number;
  y: number;
  /** 1 when it flies to the right, -1 to the left, and how steep that is, in degrees. */
  head: 1 | -1;
  tilt: number;
  /** Which drawing shows its wings. */
  beat: number;
}

/** Where the bird is when so much of its way is done. */
export function along(share: number): OnWay {
  const done = clamp(share) * LENGTH;
  const next = lengths.findIndex((length) => length > done);
  const i = next < 0 ? lengths.length - 1 : next;
  const f = (done - lengths[i - 1]) / (lengths[i] - lengths[i - 1]);
  const [x0, y0, x1, y1] = way.slice(2 * i - 2, 2 * i + 2);
  return {
    x: x0 + (x1 - x0) * f,
    y: y0 + (y1 - y0) * f,
    head: x1 < x0 ? -1 : 1,
    tilt: clamp((Math.atan2(y1 - y0, Math.abs(x1 - x0)) * 180) / Math.PI, -32, 32) * 0.7,
    beat: Math.floor((done / BEAT) * BEATS) % BEATS,
  };
}
