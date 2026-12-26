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
import { Paintings } from "~/components/zimbabwe/Paintings";
import { readPosts } from "~/lib/content";
import { seo } from "~/lib/seo";
import { about } from "~/lib/site";

export const Route = createFileRoute("/blog/")({
  loader: () => readPosts(),
  head: () =>
    seo({
      title: "Writing",
      description: about.blog,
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
        <section aria-labelledby="writing">
          <Drawing as="div" className="px-edge pt-[99px] lg:pt-[max(112px,137*var(--u))]">
            <Title as="h1" id="writing" big={84} small={45} className="max-lg:max-w-[calc(300*var(--p))]">
              Notes from the build log
            </Title>
            <p className="mt-[15px] max-w-[590px] lg:mt-3">{about.blog}</p>
          </Drawing>
          <Paintings className="mt-5 xl:mt-[calc(-34*var(--u))]" />
          <Drawing as="div" className="px-edge">
            <p className="mt-10 max-w-[590px] lg:mt-14">Every row of stones is fifty words. A zigzag is where a new part begins.</p>
            <Towers posts={posts} />
          </Drawing>
        </section>
      </main>
      <Footer seed={7} />
    </>
  );
}
