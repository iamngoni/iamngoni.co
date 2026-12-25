//
//  iamngoni.dev
//  blog.$slug.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** One post. A tower grows beside it, or on a phone a narrow wall above it, as far as it is read. */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef } from "react";
import { Drawing } from "~/components/pencil/Drawing";
import { Title } from "~/components/pencil/Title";
import { Footer } from "~/components/shell/Footer";
import { Before } from "~/components/words/Before";
import { Body } from "~/components/words/Body";
import { ReadingPath } from "~/components/words/ReadingPath";
import { ReadingTower } from "~/components/words/ReadingTower";
import { useReading } from "~/components/words/useReading";
import { loadBody } from "~/lib/bodies";
import { readPost } from "~/lib/content";
import { longDate } from "~/lib/dates";
import { missing, seo } from "~/lib/seo";

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ params }) => {
    const found = await readPost({ data: params.slug });
    await loadBody(found.post.path);
    return found;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return missing("Post not found");
    const { slug, title, description, image, date, tags } = loaderData.post;
    return seo({
      title,
      description,
      path: `/blog/${slug}`,
      image,
      drawn: `${title}. Beside it a stone tower, drawn in pencil.`,
      article: { date, tags },
    });
  },
  component: Page,
});

function Page() {
  const { post, before } = Route.useLoaderData();
  // A new page for every post: nothing is carried over from the one before
  return <Post key={post.slug} post={post} before={before} />;
}

function Post({ post, before }: ReturnType<typeof Route.useLoaderData>) {
  const text = useRef<HTMLDivElement>(null);
  const reading = useReading(text, post);
  return (
    <>
      <main id="page">
        <article className="pt-[69px] lg:pt-0">
          <ReadingPath post={post} reading={reading} />
          <div className="px-edge lg:grid lg:grid-cols-[minmax(0,1fr)_208px] lg:gap-x-10 xl:grid-cols-[minmax(0,1fr)_calc(340*var(--u)+68px)]">
            <div>
              <Drawing
                as="header"
                className="pt-[17px] lg:pt-[max(104px,calc(116*var(--u)))]"
                bleed={{ top: 0, left: 40, right: 60 }}
              >
                <Link to="/blog" activeOptions={{ exact: true }} className="link reach ring-focus text-[17px]">
                  All notes
                </Link>
                <Title
                  as="h1"
                  big={72}
                  small={42}
                  className="mt-[calc(18*var(--p))] lg:mt-[calc(8*var(--u))] lg:w-[calc(740*var(--u))] lg:!leading-[1.085]"
                >
                  {post.title}
                </Title>
                <p className="mt-3 text-[16px] text-soft lg:mt-[18px] lg:text-[17px]">
                  {longDate(post.date)}, {post.minutes} minutes
                </p>
              </Drawing>
              <div ref={text} className="post mt-[27px] max-w-[680px] lg:mt-9">
                <Body path={post.path} />
              </div>
            </div>
            <ReadingTower post={post} reading={reading} />
          </div>
        </article>
        <Before post={before} />
      </main>
      <Footer seed={9} />
    </>
  );
}
