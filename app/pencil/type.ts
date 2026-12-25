//
//  iamngoni.dev
//  type.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Reads from the page where words and letters ended up, so that the pencil can write over a heading or
 * leave room for a name. The browser does all the setting of type; nothing is measured twice.
 */
import type { LetterRow } from "./makers/letters";
import type { Box } from "./shape";
import type { Place } from "./stage";

/** From the baseline up to the top of a text line's box, as a share of the letter size (Familjen Grotesk). */
export const ASCENT = 1.025;

function* textsIn(element: HTMLElement): Generator<Text> {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) yield node as Text;
}

export const sizeOf = (element: HTMLElement) => parseFloat(getComputedStyle(element).fontSize);

/** The letters of a heading, row by row, as the browser has set them. */
export function lettersIn({ element, boxOf }: Place): LetterRow[] {
  const size = sizeOf(element);
  const rows: { baseline: number; letters: { char: string; x: number; width: number }[] }[] = [];
  const range = document.createRange();
  for (const text of textsIn(element)) {
    let at = 0;
    for (const char of text.data) {
      range.setStart(text, at);
      at += char.length;
      range.setEnd(text, at);
      if (/\s/.test(char)) continue;
      const [x0, y0, x1] = boxOf(range);
      if (x1 <= x0) continue;
      const baseline = y0 + ASCENT * size;
      let row = rows.at(-1);
      if (!row || Math.abs(row.baseline - baseline) > size * 0.3) rows.push((row = { baseline, letters: [] }));
      row.letters.push({ char, x: x0, width: x1 - x0 });
    }
  }
  return rows;
}

/** The box around all words of an element, without the empty space beside them. */
export function wordsIn({ element, boxOf }: Place): Box | undefined {
  const range = document.createRange();
  let found: [number, number, number, number] | undefined;
  for (const text of textsIn(element)) {
    if (!text.data.trim()) continue;
    range.selectNodeContents(text);
    const [x0, y0, x1, y1] = boxOf(range);
    if (x1 <= x0) continue;
    found = found
      ? [Math.min(found[0], x0), Math.min(found[1], y0), Math.max(found[2], x1), Math.max(found[3], y1)]
      : [x0, y0, x1, y1];
  }
  return found;
}
