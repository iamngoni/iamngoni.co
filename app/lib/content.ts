//
//  iamngoni.dev
//  content.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * What the pages ask the server for. The texts stay there; a page only gets what it shows. Each
 * function runs on the server, also when somebody moves from page to page.
 */
import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { today } from "./dates";

const slugOf = (value: unknown): string => {
  if (typeof value !== "string" || value.length > 200) throw notFound();
  return value;
};

/** The day it is, the same for the server and the browser. */
export const readToday = createServerFn({ method: "GET" }).handler(async () => today());

export const readHome = createServerFn({ method: "GET" }).handler(async () => {
  const [{ lastYear }, { postCards }, { poemCards }] = await Promise.all([
    import("./contributions"),
    import("./blog"),
    import("./poetry"),
  ]);
  return {
    today: today(),
    year: await lastYear(),
    posts: postCards()
      .slice(0, 4)
      .map(({ slug, title, date, minutes }) => ({ slug, title, date, minutes })),
    poems: poemCards()
      .slice(0, 4)
      .map(({ slug, title, opening }) => ({ slug, title, opening })),
  };
});

export const readPosts = createServerFn({ method: "GET" }).handler(async () =>
  (await import("./blog")).postCards(),
);

export const readPost = createServerFn({ method: "GET" })
  .validator(slugOf)
  .handler(async ({ data }) => {
    const { postCalled, postCards } = await import("./blog");
    const post = postCalled(data);
    if (!post) throw notFound();
    const all = postCards();
    const at = all.findIndex(({ slug }) => slug === post.slug);
    return { post, before: all[(at + 1) % all.length] };
  });

export const readPoems = createServerFn({ method: "GET" }).handler(async () =>
  (await import("./poetry")).poemCards(),
);

export const readPoem = createServerFn({ method: "GET" })
  .validator(slugOf)
  .handler(async ({ data }) => {
    const { poemBefore, poemCalled } = await import("./poetry");
    const poem = poemCalled(data);
    if (!poem) throw notFound();
    return { poem, before: poemBefore(poem.slug) };
  });
