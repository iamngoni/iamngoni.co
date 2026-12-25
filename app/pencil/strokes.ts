//
//  iamngoni.dev
//  strokes.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** How strokes travel from the hand that makes them to the pencil that puts them on the page. */

/** Strokes in the order they are drawn, packed for the graphics card. */
export interface PackedStrokes {
  /** 16 bytes a point: x, y and time as floats, then half width, pressure, lead and place in the stroke. */
  points: ArrayBuffer;
  pointCount: number;
  /** The first point of every stroke, and one more entry for the end. */
  first: Uint32Array;
  /** When each stroke begins. */
  starts: Float32Array;
  /** When the last of the strokes up to this one ends. */
  reach: Float32Array;
  /** The box around every stroke, its thickness included: left, top, right, bottom. */
  boxes: Float32Array;
}

/** Bytes for one point in `PackedStrokes.points`. */
export const POINT_BYTES = 16;
/** Half widths are kept in steps of 1/64. */
export const WIDTH_STEPS = 64;
/** Marks the first and the last point of a stroke. */
export const FIRST = 1;
export const LAST = 2;
