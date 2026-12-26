//
//  iamngoni.dev
//  drawn.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Drawings that are finished before the page asks for them: the falls, the rocks, the bridge and the other
 * places of Zimbabwe. Their files hold every stroke, packed by the design's own scripts (zimbabwe/pack.py).
 * One file can have more than one sheet, so that a train can be drawn apart from its bridge.
 */
import { BLUE, GREY, type Lead } from "../leads";
import { Sheet } from "../sheet";

interface Packed {
  strokes: number;
  points: number;
  /** The numbers of all strokes as text, those of one kind next to each other. */
  ink: string;
  /** Outlines (x, y, x, y ...) of what nothing behind it can be seen through. */
  cover?: readonly (readonly number[])[];
}

export interface DrawnFile {
  width: number;
  height: number;
  sheets: Record<string, Packed>;
  /** Places in the drawing that the page has to know, by name. */
  marks?: Record<string, readonly number[]>;
}

/** Lengths are kept in quarters of a unit, half widths in steps of 1/32, moments in steps of 1/500, pressure as its root. */
const FINE = 4;
const WIDE = 32;
const MOMENTS = 500;
const LASTS = 250;
const PRESS = 63;
/** A lighter stroke is also a little thinner. */
const THIN = 0.74;

const bytesOf = (text: string): Uint8Array => {
  const letters = atob(text);
  const bytes = new Uint8Array(letters.length);
  for (let i = 0; i < letters.length; i++) bytes[i] = letters.charCodeAt(i);
  return bytes;
};

/** All strokes of one sheet. With `lead` every one of them is drawn with that pencil. */
export function unpack({ strokes, points, ink }: Packed, lead?: Lead): Sheet {
  const bytes = bytesOf(ink);
  const sheet = new Sheet(1);
  let from = 0;
  const row = (length: number) => bytes.subarray(from, (from += length));
  const counts = row(strokes);
  const styles = row(strokes);
  const moments = row(strokes);
  const lasts = row(strokes);
  const [xLow, xHigh, yLow, yHigh] = [row(strokes), row(strokes), row(strokes), row(strokes)];
  const signed = (rows: Uint8Array) => new Int8Array(rows.buffer, rows.byteOffset, rows.length);
  const dx = signed(row(points - strokes));
  const dy = signed(row(points - strokes));
  const press = row(points);
  const whole = (low: number, high: number) => ((((high << 8) | low) << 16) >> 16) / FINE;

  let step = 0;
  let point = 0;
  let at = 0;
  for (let s = 0; s < strokes; s++) {
    const n = counts[s];
    at += moments[s];
    let most = 1;
    for (let i = 0; i < n; i++) most = Math.max(most, press[point + i]);
    const half = (styles[s] & 127) / WIDE;
    let x = whole(xLow[s], xHigh[s]);
    let y = whole(yLow[s], yHigh[s]);
    const way = new Float32Array(4 * n);
    for (let i = 0; i < n; i++) {
      if (i) {
        x += dx[step] / FINE;
        y += dy[step] / FINE;
        step += 1;
      }
      const force = press[point + i];
      way.set([x, y, half * (THIN + (1 - THIN) * (force / most) ** 2), (force / PRESS) ** 2], 4 * i);
    }
    point += n;
    sheet.add(way, lead ?? (styles[s] & 128 ? BLUE : GREY), at / MOMENTS, lasts[s] / LASTS);
  }
  return sheet;
}

const sheets = new WeakMap<Packed, Sheet>();

/** One sheet of a file. It is unpacked once, and kept as long as its file. */
export function sheetOf(file: DrawnFile, name: string): Sheet {
  const packed = file.sheets[name];
  if (!packed) throw new Error(`There is no sheet "${name}"`);
  let sheet = sheets.get(packed);
  if (!sheet) sheets.set(packed, (sheet = unpack(packed)));
  return sheet;
}

/** The outlines of a sheet, moved to their place on the page. */
export const coverOf = (file: DrawnFile, name: string, { scale, x, y }: { scale: number; x: number; y: number }) =>
  (file.sheets[name].cover ?? []).map((rim) => rim.map((v, i) => (v / FINE) * scale + (i % 2 ? y : x)));
