//
//  iamngoni.dev
//  blog.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The posts in content/blog, as the pages need them. Only the server reads this module, so the text
 * of every post does not travel to people who read one of them.
 */
import { isCalled, plainText, readFiles, shorten, typographic, type ContentFile } from "./files";
import { lengthOf, type Length } from "./reading";

export interface PostCard extends Length {
  slug: string;
  title: string;
  date: string;
  /** What it is about, in a sentence or two. */
  intro: string;
}

export interface Post extends PostCard {
  /** The file, to find its compiled text. */
  path: string;
  description: string;
  tags: string[];
  image?: { src: string; alt?: string; width?: string; height?: string };
}

const files = readFiles(
  import.meta.glob("/content/blog/*.mdx", { eager: true, import: "default", query: "?raw" }) as Record<
    string,
    string
  >,
);

const withoutTitle = (body: string) => body.replace(/^\s*# .+\n+/, "");

function introOf({ meta, body }: ContentFile): string {
  if (meta.description) return meta.description;
  const first = withoutTitle(body).split(/\n\s*\n/)[0] ?? "";
  return shorten(plainText(first), 240);
}

const card = (file: ContentFile): PostCard => ({
  slug: file.slug,
  title: typographic(file.title),
  date: file.date,
  intro: typographic(introOf(file)),
  ...lengthOf(withoutTitle(file.body)),
});

export const postCards = (): PostCard[] => files.map(card);

/** What stands below the title, as it was written. */
export const textOf = ({ path }: Post) => withoutTitle(files.find((file) => file.path === path)?.body ?? "");

export function postCalled(slug: string): Post | undefined {
  const file = files.find(isCalled(slug));
  if (!file) return undefined;
  const { meta, path } = file;
  return {
    ...card(file),
    path,
    description: shorten(introOf(file), 160),
    tags: (meta.tags ?? "").split(",").map((tag) => tag.trim()).filter(Boolean),
    image: meta.image
      ? { src: meta.image, alt: meta.imageAlt, width: meta.imageWidth, height: meta.imageHeight }
      : undefined,
  };
}
