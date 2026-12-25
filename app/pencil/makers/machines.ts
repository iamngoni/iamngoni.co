//
//  iamngoni.dev
//  machines.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The three computers that everything is made on: a MacBook Pro, a Mac mini, and an HP laptop with Ubuntu. */
import { BLUE, GREY } from "../leads";
import { both, box, outline, without, type Box } from "../shape";
import type { Sheet } from "../sheet";
import { rounded } from "./devices";

export type Machine = "macbook" | "mini" | "hp";

/** How wide and how high each of them is drawn, in units of its own. */
export const MACHINES: Record<Machine, readonly [number, number]> = {
  macbook: [396, 250],
  mini: [150, 76],
  hp: [404, 246],
};

const at = (points: readonly number[], x: number, y: number) => points.map((v, i) => v + (i % 2 ? y : x));

/** A closed line, drawn twice, as a hand does it that looks for the shape. */
function edge(sheet: Sheet, path: readonly number[], press = 0.86, width = 2, from = 0.1): void {
  const half = (path.length >> 2) * 2;
  for (const part of [path.slice(0, half + 2), path.slice(half)]) {
    sheet.line(part, { width, press, wobble: 0.7, over: 3, rise: 0.06, fall: 0.1, least: 0.5, step: 6, at: from, lasts: 0.2 });
  }
  sheet.line(path, { width: width * 0.8, press: press * 0.4, wobble: 1.3, step: 7, at: from + 0.05, lasts: 0.25 });
}

const shade = (sheet: Sheet, place: ReturnType<typeof box>, press: number, gap = 4.4, when = 0.5) =>
  sheet.hatch(place, { angle: -56, gap, press, width: 2, inset: 0.8, when, lasts: 0.05 });

/** Rows of words that nobody has to read: how far each is moved in, and how long its parts are. */
function rows(sheet: Sheet, [x0, y0, x1]: Box, lines: readonly (readonly number[])[], pitch: number): void {
  lines.forEach(([into, ...parts], i) => {
    let x = x0 + into;
    const y = y0 + i * pitch;
    parts.forEach((long, k) => {
      const end = Math.min(x1, x + long);
      if (end - x > 3) {
        sheet.line([x, y, end, y], { width: 2.7, press: 0.58, lead: (i + k) % 4 === 1 ? BLUE : GREY, wobble: 0.5, rise: 0.05, fall: 0.1, least: 0.7, step: 4, at: 0.62 + 0.02 * i, lasts: 0.03 });
      }
      x = end + 8;
    });
  });
}

/** What a computer stands on gets a little shade. */
function under(sheet: Sheet, x0: number, x1: number): void {
  for (let i = 0; i < 3; i++) {
    sheet.line([x0 + 6 + i * 8, 2.5 + i * 2.4, x1 - 8 - i * 14, 2.5 + i * 2.4], { width: 2.2, press: 0.56 - 0.14 * i, wobble: 0.6, at: 0.6, lasts: 0.05 });
  }
}

/** Code in an editor, with its files on the left. */
function macbook(sheet: Sheet): void {
  const screen: Box = [-150, -222, 150, -32];
  const lid = rounded([-160, -232, 160, -20], 13);
  edge(sheet, lid);
  edge(sheet, rounded(screen, 7), 0.66, 1.6, 0.2);
  shade(sheet, without(outline(lid), box(...screen)), 0.5, 3.4);
  // The notch
  const notch = [-22, -222, -20, -213, 20, -213, 22, -222];
  sheet.line(notch, { width: 1.6, press: 0.7, wobble: 0.3, step: 4, at: 0.3, lasts: 0.05 });
  shade(sheet, outline(notch), 0.6, 2.6);

  sheet.line([-96, -221, -96, -33], { width: 1.5, press: 0.46, wobble: 0.5, at: 0.5, lasts: 0.05 });
  rows(sheet, [-138, -200, -102, -40], [[0, 26], [5, 22], [5, 28], [5, 18], [0, 24], [5, 25], [5, 20]], 17);
  rows(
    sheet,
    [-80, -198, 138, -40],
    [[0, 34, 62], [0, 26, 40, 34], [16, 70, 30], [16, 44, 24, 52], [32, 90], [32, 38, 60], [16, 26], [0, 12], [0, 30, 76]],
    17,
  );

  const base = [-198, -20, 198, -20, 198, -12, 184, -2, -184, -2, -198, -12, -198, -20];
  edge(sheet, base, 0.86, 1.9, 0.3);
  sheet.line([-32, -20, -28, -14, 28, -14, 32, -20], { width: 1.5, press: 0.66, wobble: 0.2, step: 4, at: 0.45, lasts: 0.03 });
  shade(sheet, without(outline(base), box(-31, -21, 31, -14)), 0.44, 4);
  under(sheet, -190, 190);
}

/** A small box with round edges, seen a little from above, with its two sockets and its light. */
function mini(sheet: Sheet): void {
  const front = rounded([-68, -52, 68, -4], 15);
  edge(sheet, front, 0.88, 2);
  const top = [-61, -50, -48, -68, 48, -68, 61, -50];
  sheet.line(top, { width: 1.7, press: 0.72, wobble: 0.5, step: 6, at: 0.3, lasts: 0.1 });
  sheet.line([-30, -59, 0, -61, 30, -59], { width: 1.3, press: 0.3, wobble: 0.3, step: 4, at: 0.45, lasts: 0.05 });
  shade(sheet, both(outline(front), box(-70, -17, 70, -3)), 0.5, 3.6);
  shade(sheet, both(outline(front), box(-70, -54, -54, -3)), 0.46, 3.6);
  for (const x of [-34, -14]) sheet.line([x, -28, x + 11, -28], { width: 4.6, press: 0.8, wobble: 0.1, step: 2, at: 0.55, lasts: 0.03 });
  sheet.line([12, -28, 14, -28], { width: 5, press: 0.7, wobble: 0, step: 1, at: 0.58, lasts: 0.01 });
  sheet.line([46, -28, 48.4, -28], { width: 4.4, press: 1, lead: BLUE, wobble: 0, step: 1, at: 0.62, lasts: 0.01 });
  under(sheet, -66, 66);
}

/** A thicker laptop with a wide screen and a terminal on it. */
function hp(sheet: Sheet): void {
  const screen: Box = [-158, -218, 158, -40];
  const lid = rounded([-170, -230, 170, -24], 6);
  edge(sheet, lid);
  edge(sheet, rounded(screen, 2), 0.66, 1.6, 0.2);
  shade(sheet, without(outline(lid), box(...screen)), 0.62, 3.2);
  for (const x of [-116, 116]) edge(sheet, at([-20, 0, 20, 0, 20, 8, -20, 8, -20, 0], x, -25), 0.7, 1.6, 0.3);

  // Its prompt waits at the end of the last row
  rows(sheet, [-142, -198, 142, -44], [[0, 12, 52, 26], [0, 96, 40], [0, 74, 30, 60], [0, 120], [0, 12, 44, 36, 22], [0, 58, 88], [0, 12]], 21);
  shade(sheet, box(-118, -80, -107, -64), 0.86, 2.2, 0.8);
  sheet.tint(sheet.length - 6);

  const base = [-202, -17, 202, -17, 202, -4, 194, -1, -194, -1, -202, -4, -202, -17];
  edge(sheet, base, 0.88, 2, 0.3);
  shade(sheet, outline(base), 0.5, 3.8);
  for (const x of [-150, 138]) sheet.line([x, -9, x + 14, -9], { width: 3.4, press: 0.7, wobble: 0.1, step: 2, at: 0.55, lasts: 0.02 });
  under(sheet, -196, 196);
}

const DRAW: Record<Machine, (sheet: Sheet) => void> = { macbook, mini, hp };

/** Draws a machine that stands on 0, with its middle at 0. */
export const drawMachine = (sheet: Sheet, machine: Machine): void => DRAW[machine](sheet);
