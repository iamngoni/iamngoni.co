//
//  iamngoni.dev
//  letters.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Headings the way a sign painter drafts them: blue guide lines first, then the outline of each
 * letter, then slanting strokes inside. The page says where each letter stands, so the drawing lies
 * exactly on the real text. The outlines are those of Familjen Grotesk Bold (letters.json).
 */
import font from "../letters.json";
import { clamp } from "../field";
import { outline } from "../shape";
import type { Sheet } from "../sheet";

/** How a heading looks: only outlines, filled with one row of strokes, or dark with a second one. */
export type LetterStyle = "outline" | "plain" | "dark";

export interface LetterRow {
  /** The line the letters stand on. */
  baseline: number;
  letters: readonly { char: string; x: number; width: number }[];
}

export interface Lettering {
  size: number;
  rows: readonly LetterRow[];
  look: LetterStyle;
  /** How far the guide lines run past the words, left and right. */
  past: readonly [number, number];
  /** The part of the time in which each row begins, and how long one takes. */
  pace?: readonly [number, number];
}

const glyphs = font.letters as Record<string, string>;
const TURN = (34 * Math.PI) / 180;
const known = new Map<string, number[][]>();

/** The share of the letter size from the baseline up to the top of a text line's box. */
export const ASCENT = font.ascent / font.unit;

/** Whether every letter of a text can be drawn. */
export const canWrite = (text: string) =>
  [...text].every((char) => glyphs[char] !== undefined || /\s/.test(char));

/** The closed outlines of one letter, one unit high, y going down. */
function ringsOf(char: string): number[][] {
  const old = known.get(char);
  if (old) return old;

  const rings: number[][] = [];
  let ring: number[] = [];
  let px = 0;
  let py = 0;
  const k = 1 / font.unit;
  const put = (x: number, y: number) => {
    const n = ring.length;
    if (n && Math.hypot(ring[n - 2] - x * k, ring[n - 1] + y * k) < 1e-5) return;
    ring.push(x * k, -y * k);
  };
  for (const [, op, rest] of (glyphs[char] ?? "").matchAll(/([MLQZ])([^MLQZ]*)/g)) {
    const v = rest.match(/-?\d+/g)?.map(Number) ?? [];
    if (op === "M") {
      ring = [];
      put(v[0], v[1]);
    } else if (op === "L") {
      put(v[0], v[1]);
    } else if (op === "Q") {
      for (let i = 1; i <= 8; i++) {
        const t = i / 8;
        const a = (1 - t) * (1 - t);
        const b = 2 * t * (1 - t);
        const c = t * t;
        put(a * px + b * v[0] + c * v[2], a * py + b * v[1] + c * v[3]);
      }
    } else {
      const n = ring.length;
      if (n > 4 && Math.hypot(ring[0] - ring[n - 2], ring[1] - ring[n - 1]) < 1e-5) ring.length -= 2;
      if (ring.length > 4) rings.push(ring);
    }
    if (v.length) {
      px = v[v.length - 2];
      py = v[v.length - 1];
    }
  }
  known.set(char, rings);
  return rings;
}

/** Splits an outline where it turns sharply: each piece is one stroke of the hand. */
function strokesOf(ring: readonly number[]): number[][] {
  const n = ring.length / 2;
  const angle = (i: number) => {
    const j = (i + 1) % n;
    return Math.atan2(ring[2 * j + 1] - ring[2 * i + 1], ring[2 * j] - ring[2 * i]);
  };
  const corners: number[] = [];
  for (let i = 0; i < n; i++) {
    const turn = angle(i) - angle((i + n - 1) % n);
    const size = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
    if (size > TURN) corners.push(i);
  }
  if (!corners.length) return [[...ring, ring[0], ring[1]]];
  return corners.map((from, c) => {
    const to = corners[(c + 1) % corners.length];
    const piece: number[] = [];
    for (let i = from; ; i = (i + 1) % n) {
      piece.push(ring[2 * i], ring[2 * i + 1]);
      if (i === to && piece.length > 2) break;
    }
    return piece;
  });
}

interface Hand {
  ink: number;
  edge: number;
  line: number;
  gap: number;
  angle: number;
  guides: boolean;
}

function hands(look: LetterStyle, size: number): Hand[] {
  const line = size > 60 ? 1.7 : 1.45;
  if (look === "outline") {
    return [{ ink: 0, edge: 0.5, line: size > 60 ? 1.35 : 1.2, gap: 0, angle: -52, guides: true }];
  }
  if (look === "plain") {
    return [{ ink: 0.62, edge: 0.78, line, gap: Math.max(2.6, size * 0.046), angle: -52, guides: true }];
  }
  return [
    { ink: 0.74, edge: 0.86, line, gap: Math.max(2.6, size * 0.036), angle: -52, guides: true },
    // A second row of strokes across the first
    { ink: 0.62, edge: 0, line: 1.5, gap: 3.4, angle: -34, guides: false },
  ];
}

export function drawLetters(sheet: Sheet, lettering: Lettering): void {
  const { size, rows, look, past, pace } = lettering;
  const each = pace?.[1] ?? (rows.length > 1 ? 0.62 : 1);
  const later = pace?.[0] ?? (rows.length > 1 ? (1 - each) / (rows.length - 1) : 0);
  hands(look, size).forEach((hand, second) => {
    rows.forEach((row, r) => writeRow(sheet, row, size, hand, past, r * later + second * 0.06, each));
  });
}

function writeRow(
  sheet: Sheet,
  { baseline, letters }: LetterRow,
  size: number,
  { ink, edge, line, gap, angle, guides }: Hand,
  past: readonly [number, number],
  start: number,
  length: number,
): void {
  if (!letters.length) return;
  const random = sheet.random;
  const x0 = letters[0].x;
  const last = letters[letters.length - 1];
  const x1 = last.x + last.width;
  if (guides) {
    [
      [baseline, 0.5],
      [baseline - (font.cap / font.unit) * size, 0.42],
      [baseline - (font.small / font.unit) * size, 0.3],
    ].forEach(([y, press], i) => {
      sheet.guide(x0 - past[0], y, x1 + past[1], y, {
        press,
        over: Math.min(10, past[0]),
        at: start + length * 0.04 * i,
        lasts: length * 0.16,
      });
    });
  }

  for (const { char, x, width } of letters) {
    const rings = ringsOf(char).map((ring) => ring.map((v, i) => v * size + (i % 2 ? baseline : x)));
    if (!rings.length) continue;
    const at = start + length * (0.16 + (0.7 * (x - x0)) / Math.max(x1 - x0, 1));
    const strokes = edge ? rings.flatMap(strokesOf) : [];
    strokes.forEach((stroke, m) => {
      const n = stroke.length;
      let way = 0;
      for (let i = 2; i < n; i += 2) {
        way += Math.hypot(stroke[i] - stroke[i - 2], stroke[i + 1] - stroke[i - 1]);
      }
      const straight = way / Math.max(Math.hypot(stroke[n - 2] - stroke[0], stroke[n - 1] - stroke[1]), 1e-6) < 1.02;
      const time = at + (length * 0.06 * m) / strokes.length;
      sheet.line(stroke, {
        width: line,
        press: edge * random.uniform(0.86, 1.1),
        wobble: 0.45,
        over: size * (straight ? 0.03 : 0.012),
        rise: 0.06,
        fall: 0.14,
        least: 0.45,
        step: 3.5,
        at: time,
        lasts: length * 0.03,
      });
      if (way > size * 0.3 && random.next() < 0.55) {
        const ox = random.normal(0, 0.55);
        const oy = random.normal(0, 0.55);
        sheet.line(
          stroke.map((v, i) => v + (i % 2 ? oy : ox)),
          {
            width: line * 0.8,
            press: edge * 0.45,
            wobble: 0.7,
            over: straight ? size * 0.045 : 0,
            rise: 0.12,
            fall: 0.3,
            step: 4,
            at: time + length * 0.02,
            lasts: length * 0.03,
          },
        );
      }
    });
    if (ink) {
      sheet.hatch(outline(...rings), {
        angle,
        gap,
        press: ink,
        width: line * 1.12,
        inset: 0.5,
        when: (px) => at + length * (0.05 + 0.06 * clamp((px - x) / Math.max(width, 1))),
        lasts: length * 0.008,
      });
    }
  }
}
