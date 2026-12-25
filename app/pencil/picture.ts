//
//  iamngoni.dev
//  picture.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * A drawing after a photo or a screenshot. The file holds its lines as rows of numbers and small maps
 * of its tone as text; the strokes that make the shade are only worked out here. The files are written
 * by the design's scripts (portrait_for_site.py and apps_for_site.py).
 */
import { clamp, type Field } from "./field";
import type { Lead } from "./leads";
import type { Sheet } from "./sheet";

/** Lead, wobble, rise, fall, least, over, step and duration of a line. */
type Style = readonly number[];

export interface PictureFile {
  /** One number of a map stands for a square this wide. */
  cell: number;
  /** How many numbers a map has across and down. */
  width: number;
  height: number;
  dark: string;
  styles: readonly Style[];
  /** Style, width and pressure in hundredths, moment in thousandths, then the way in half steps. */
  lines: readonly (readonly number[])[];
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const STEPS = LETTERS.length;
const VALUE = new Map([...LETTERS].map((letter, i) => [letter.charCodeAt(0), i]));

/**
 * Reads a map. Each letter says how far a number is from the one that would follow if the light went
 * on evenly, so quiet places are long rows of the same letter.
 */
export function readMap(text: string, width: number, height: number): Uint8Array {
  const out = new Uint8Array(width * height);
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i++) {
      const left = x ? out[i - 1] : 0;
      const up = y ? out[i - width] : 0;
      const guess = x && y ? clamp(left + up - out[i - width - 1], 0, STEPS - 1) : left + up;
      const code = VALUE.get(text.charCodeAt(i)) ?? 0;
      const off = code % 2 ? STEPS - (code + 1) / 2 : code / 2;
      out[i] = (guess + off) % STEPS;
    }
  }
  return out;
}

/** What a map says about any point of the picture, from 0 to 1, soft between its numbers. */
export function toneOf(map: Uint8Array, width: number, height: number, cell: number): Field {
  const at = (x: number, y: number) =>
    x < 0 || y < 0 || x >= width || y >= height ? 0 : map[y * width + x];
  return (px, py) => {
    const u = px / cell - 0.5;
    const v = py / cell - 0.5;
    const x = Math.floor(u);
    const y = Math.floor(v);
    const fx = u - x;
    const fy = v - y;
    const top = at(x, y) * (1 - fx) + at(x + 1, y) * fx;
    const low = at(x, y + 1) * (1 - fx) + at(x + 1, y + 1) * fx;
    return (top * (1 - fy) + low * fy) / (STEPS - 1);
  };
}

/** Draws the lines of a picture. `unit` is one unit of the page, measured in those of the picture. */
export function drawLines(sheet: Sheet, { styles, lines }: PictureFile, unit: number): void {
  for (const [style, width, press, at, ...way] of lines) {
    const [lead, wobble, rise, fall, least, over, step, lasts] = styles[style];
    for (let i = 2; i < way.length; i++) way[i] += way[i - 2];
    sheet.line(
      way.map((v) => v / 2),
      {
        width: (width / 100) * unit,
        press: press / 100,
        lead: lead as Lead,
        wobble,
        rise,
        fall,
        least,
        over,
        step,
        at: at / 1000,
        lasts,
      },
    );
  }
}
