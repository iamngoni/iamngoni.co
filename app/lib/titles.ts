//
//  iamngoni.dev
//  titles.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** How big a name can be written, so that it fits into its place in one line or two. */

const NARROW = /[Iijltfr.,:;'’!|\-\s]/;
const WIDE = /[mwMW]/;
const CAPITAL = /[A-Z#]/;

/** Roughly how wide a bold text is, as a share of the size of its letters. */
export const widthOf = (text: string) =>
  [...text].reduce(
    (sum, letter) =>
      sum + (NARROW.test(letter) ? 0.33 : WIDE.test(letter) ? 0.86 : CAPITAL.test(letter) ? 0.66 : 0.56),
    0,
  );

/** How much room a title has, in units of the design. */
export interface TitleRoom {
  wide: number;
  phone: number;
  /** When it can be this big in one line, it stays on one. Otherwise two bigger ones are better. */
  enough: number;
  /** It never gets bigger than this, on a wide screen and on a phone. */
  most: readonly [number, number];
}

export const BESIDE_PICTURE: TitleRoom = { wide: 474, phone: 330, enough: 84, most: [120, 76] };
export const OVER_POEM: TitleRoom = { wide: 700, phone: 350, enough: 66, most: [96, 68] };

/** The width of a name, or that of its longer half when it is better broken in two. */
export function longestLine(name: string, { wide, enough }: TitleRoom = BESIDE_PICTURE): number {
  const whole = widthOf(name);
  if (wide / whole >= enough) return whole;
  const words = name.split(" ");
  return words.reduce(
    (best, _, i) =>
      i === 0
        ? best
        : Math.min(best, Math.max(widthOf(words.slice(0, i).join(" ")), widthOf(words.slice(i).join(" ")))),
    whole,
  );
}

/** For a wide screen and for a phone. */
export function titleSize(name: string, room: TitleRoom = BESIDE_PICTURE): { big: number; small: number } {
  const longest = longestLine(name, room);
  const [big, small] = room.most;
  return {
    big: Math.min(big, Math.floor(room.wide / longest)),
    small: Math.min(small, Math.floor(room.phone / longest)),
  };
}
