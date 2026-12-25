//
//  iamngoni.dev
//  blog.index.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The build log: every post as a tower that is as tall as the post is long to read. */
import { createFileRoute } from "@tanstack/react-router";
import { Drawing } from "~/components/pencil/Drawing";
import { Title } from "~/components/pencil/Title";
import { Footer } from "~/components/shell/Footer";
import { Towers } from "~/components/words/Towers";
import { readPosts } from "~/lib/content";
import { seo } from "~/lib/seo";

const ABOUT =
  "Engineering notes, shipped experiments, architecture decisions, and the parts of software work that are easier to explain after the code exists.";

export const Route = createFileRoute("/blog/")({
  loader: () => readPosts(),
  head: () =>
    seo({
      title: "Writing",
      description: ABOUT,
      path: "/blog",
      drawn: "Stone towers in pencil, one for each post. Notes from the build log.",
    }),
  component: Writing,
});

function Writing() {
  const posts = Route.useLoaderData();
  return (
    <>
      <main id="page">
        <Drawing className="px-edge pt-[99px] lg:pt-[max(112px,137*var(--u))]" aria-labelledby="writing">
          <Title as="h1" id="writing" big={84} small={45} className="max-lg:max-w-[calc(300*var(--p))]">
            Notes from the build log
          </Title>
          <p className="mt-[15px] max-w-[590px] lg:mt-3">{ABOUT}</p>
          <p className="mt-3.5 max-w-[590px] text-[15.5px] leading-[1.4] text-soft lg:text-[16px]">
            Every row of stones is fifty words. A zigzag is where a new part begins.
          </p>
          <Towers posts={posts} />
        </Drawing>
      </main>
      <Footer seed={7} />
    </>
  );
}
