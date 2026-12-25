//
//  iamngoni.dev
//  files.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Reads the Markdown files of posts and poems: what stands between the two lines of dashes at their
 * top, and the text below. A file without that part still has a title, and its date from its name.
 */
export interface ContentFile {
  /** Where it is, for finding the same post among the compiled ones. */
  path: string;
  slug: string;
  /** The name of the file, which works as an address too. */
  name: string;
  title: string;
  /** "2026-12-25" */
  date: string;
  meta: Record<string, string>;
  body: string;
}

function split(text: string): { meta: Record<string, string>; body: string } {
  const [whole, head] = text.match(/^---\n([\s\S]*?)\n---\n*/) ?? ["", ""];
  const meta: Record<string, string> = {};
  for (const line of head.split("\n")) {
    const [, key, value] = line.match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/) ?? [];
    if (key) meta[key] = value.replace(/^["']|["']$/g, "");
  }
  return { meta, body: text.slice(whole.length).trimEnd() };
}

const titleFrom = (slug: string) =>
  slug.replace(/(^|-)(\w)/g, (_, gap: string, letter: string) => (gap && " ") + letter.toUpperCase());

export function readFile(path: string, text: string): ContentFile {
  const name = path.replace(/^.*\/|\.mdx?(\?.*)?$/g, "");
  const [, plain = name, day = ""] = name.match(/^(.*)-(\d{4}-\d{2}-\d{2})$/) ?? [];
  const { meta, body } = split(text);
  return {
    path: path.replace(/\?.*$/, ""),
    slug: meta.slug ?? plain,
    name,
    title: meta.title ?? body.match(/^# (.+)$/m)?.[1] ?? titleFrom(plain),
    date: meta.date ?? day,
    meta,
    body,
  };
}

/** All files of a folder, the newest first. */
export const readFiles = (texts: Record<string, string>): ContentFile[] =>
  Object.entries(texts)
    .map(([path, text]) => readFile(path, text))
    .sort((a, b) => b.date.localeCompare(a.date));

/** Whether an address means this file: by its short name or by its full one. */
export const isCalled = (slug: string) => (file: { slug: string; name: string }) =>
  file.slug === slug || file.name === slug;

/** Real quotation marks and apostrophes. What stands in front of a mark says which way it opens. */
export const typographic = (text: string, before = "") =>
  text.replace(/["']/g, (mark, at: number) => {
    if (mark === "'") return "’";
    const previous = at ? text[at - 1] : before;
    return !previous || /[\s([{—–-]/.test(previous) ? "“" : "”";
  });

/** Markdown without its marks, on one line. */
export const plainText = (markdown: string) =>
  markdown
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__|`|\*|(?<!\w)_|_(?!\w))/g, "")
    .replace(/^[>#\-\s]+/gm, "")
    .replace(/\s+/g, " ")
    .trim();

/** As many whole sentences as fit, or else as many words. */
export function shorten(text: string, most: number): string {
  if (text.length <= most) return text;
  const start = text.slice(0, most);
  const sentence = start.match(/^[\s\S]*[.?!](?=\s)/)?.[0];
  return sentence && sentence.length > most / 3 ? sentence : `${start.replace(/\s+\S*$/, "")}...`;
}
