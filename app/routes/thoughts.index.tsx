//
//  iamngoni.dev
//  thoughts.index.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The poems: every one is a dry stone wall with a stone for each of its lines. */
import { createFileRoute } from "@tanstack/react-router";
import { Drawing } from "~/components/pencil/Drawing";
import { Title } from "~/components/pencil/Title";
import { Footer } from "~/components/shell/Footer";
import { PoemWalls } from "~/components/words/PoemWalls";
import { Pool } from "~/components/zimbabwe/Pool";
import { readPoems } from "~/lib/content";
import { seo } from "~/lib/seo";
import { about } from "~/lib/site";

export const Route = createFileRoute("/thoughts/")({
  loader: () => readPoems(),
  head: () =>
    seo({
      title: "Intrusive Thoughts",
      description: about.thoughts,
      path: "/thoughts",
      drawn: "A dry stone wall in front of the moon, drawn in pencil. Verses from the quiet hours.",
    }),
  component: Thoughts,
});

function Thoughts() {
  const poems = Route.useLoaderData();
  return (
    <>
      <main id="page">
        <section aria-labelledby="thoughts">
          <Drawing as="div" className="px-edge pt-[99px] lg:pt-[max(112px,137*var(--u))]">
            <Title as="h1" id="thoughts" big={84} small={45} className="max-lg:max-w-[calc(300*var(--p))]">
              Verses from the quiet hours
            </Title>
            <p className="mt-[15px] max-w-[560px] lg:mt-3">{about.thoughts}</p>
          </Drawing>
          <Pool className="mt-6 lg:mt-7" />
          <Drawing as="div" className="px-edge">
            <p className="mt-10 max-w-[560px] lg:mt-14">Every wall is a poem, and every stone is one of its lines.</p>
            <PoemWalls poems={poems} />
          </Drawing>
        </section>
      </main>
      <Footer seed={11} />
    </>
  );
}
