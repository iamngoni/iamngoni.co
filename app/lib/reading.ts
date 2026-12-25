//
//  iamngoni.dev
//  reading.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * How long a text is, in words, minutes and courses of stones. A post is a tower with one course for
 * every fifty words, and every heading of the second level is a band of zigzag on it.
 */
import { plainText, typographic } from "./files";

const PER_COURSE = 50;
const PER_MINUTE = 220;

export interface Part {
  /** The course that carries its band. */
  course: number;
  name: string;
  /** Where its heading can be found on the page. */
  anchor: string;
}

export interface Length {
  minutes: number;
  courses: number;
  parts: Part[];
}

const wordsIn = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** The addresses of some headings on their page. Two with the same words still get different ones. */
export function anchorsOf(names: readonly string[]): string[] {
  const taken = new Set<string>();
  return names.map((name) => {
    const plain =
      name
        .toLowerCase()
        .replace(/['’"“”]/g, "")
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-|-$/g, "") || "part";
    let anchor = plain;
    for (let n = 2; taken.has(anchor); n++) anchor = `${plain}-${n}`;
    taken.add(anchor);
    return anchor;
  });
}

export function lengthOf(markdown: string): Length {
  const words = wordsIn(markdown);
  const parts: { course: number; name: string }[] = [];
  let before = 0;
  let code = false;
  for (const line of markdown.split("\n")) {
    if (line.startsWith("```")) code = !code;
    if (!code && line.startsWith("## ")) {
      parts.push({ course: Math.max(2, Math.round(before / PER_COURSE)), name: plainText(line.slice(3)) });
    }
    before += wordsIn(line);
  }
  const anchors = anchorsOf(parts.map(({ name }) => name));
  return {
    minutes: Math.max(1, Math.ceil(words / PER_MINUTE)),
    courses: Math.max(4, Math.round(words / PER_COURSE)),
    parts: parts.map(({ course, name }, i) => ({ course, name: typographic(name), anchor: anchors[i] })),
  };
}

/** A place on the page, and how many courses are read when the reader has come there. */
export interface Stop {
  top: number;
  course: number;
}

/** How many courses lie above a line on the page: in even steps from one place to the next. */
export function coursesAbove(stops: readonly Stop[], line: number): number {
  let above = 0;
  for (let i = 0; i < stops.length && stops[i].top <= line; i++) {
    const { top, course } = stops[i];
    const next = stops[i + 1];
    const share = next && next.top > top ? Math.min(1, (line - top) / (next.top - top)) : 0;
    above = Math.max(above, course + share * ((next?.course ?? course) - course));
  }
  return above;
}

/** The verses of a poem: groups of lines, without empty ones. */
export const versesOf = (body: string): string[][] =>
  body
    .split(/\n\s*\n/)
    .map((verse) => verse.split("\n").map((line) => line.trim()).filter(Boolean))
    .filter((verse) => verse.length > 0);

/**
 * How a poem begins: up to the end of its first sentence, but never more than `most` lines. A sentence
 * of a word or two does not say enough yet.
 */
export function openingOf(verses: readonly (readonly string[])[], most = 3, least = 16): string[] {
  const lines = verses.flat().slice(0, most);
  let letters = 0;
  const end = lines.findIndex((line) => {
    letters += line.length;
    return letters >= least && /[.?!…]["”’)]?$/.test(line);
  });
  return end < 0 ? lines : lines.slice(0, end + 1);
}
