//
//  iamngoni.dev
//  poetry.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The poems in content/poetry. A poem with `protected: true` is only here in its encrypted form, and
 * nothing about it is given away: not its length, and never in a list when it says `listed: false`.
 * Only the server reads this module.
 */
import { isCalled, readFiles, shorten, typographic, type ContentFile } from "./files";
import type { ProtectedContent } from "./protected-content";
import { openingOf, versesOf } from "./reading";

export interface PoemCard {
  slug: string;
  title: string;
  date: string;
  /** How many letters each line has: that is how long its stone is. */
  lengths: number[];
  /** How it begins. */
  opening: string[];
}

export interface Poem {
  slug: string;
  title: string;
  date: string;
  description: string;
  image?: { src: string; alt?: string };
  /** Either its verses, or what opens with the right word. */
  verses: string[][];
  locked?: ProtectedContent;
}

const files = readFiles(
  import.meta.glob("/content/poetry/*.md", { eager: true, import: "default", query: "?raw" }) as Record<
    string,
    string
  >,
);

const isLocked = ({ meta }: ContentFile) => meta.protected === "true";
const listed = files.filter((file) => file.meta.listed !== "false" && !isLocked(file));

const versesIn = ({ body }: ContentFile) =>
  versesOf(body).map((verse) => verse.map((line) => typographic(line)));

function card(file: ContentFile): PoemCard {
  const verses = versesIn(file);
  return {
    slug: file.slug,
    title: typographic(file.title),
    date: file.date,
    lengths: verses.flat().map((line) => line.length),
    opening: openingOf(verses),
  };
}

export const poemCards = (): PoemCard[] => listed.map(card);

export function poemCalled(slug: string): Poem | undefined {
  const file = files.find(isCalled(slug));
  if (!file) return undefined;
  const { meta, title, date } = file;
  const locked = isLocked(file);
  const verses = locked ? [] : versesIn(file);
  return {
    slug: file.slug,
    title: typographic(title),
    date,
    description: shorten(meta.description || verses[0]?.join(" ") || title, 160),
    image: meta.image && !locked ? { src: meta.image, alt: meta.imageAlt } : undefined,
    verses,
    locked: locked
      ? {
          kdf: meta.kdf ?? "PBKDF2-SHA-256",
          iterations: Number(meta.iterations) || 250_000,
          salt: meta.salt ?? "",
          iv: meta.iv ?? "",
          ciphertext: file.body.trim(),
        }
      : undefined,
  };
}

/** The poem that was written before this one, and after the oldest the newest again. */
export function poemBefore(slug: string): PoemCard | undefined {
  const at = listed.findIndex(isCalled(slug));
  return at < 0 ? undefined : card(listed[(at + 1) % listed.length]);
}
