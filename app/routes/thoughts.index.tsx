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
import { readPoems } from "~/lib/content";
import { seo } from "~/lib/seo";

const ABOUT =
  "Poems written in the margins of code — on mortality, memory, and the small, strange weather of being alive.";

export const Route = createFileRoute("/thoughts/")({
  loader: () => readPoems(),
  head: () =>
    seo({
      title: "Intrusive Thoughts",
      description: ABOUT,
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
        <Drawing className="px-edge pt-[99px] lg:pt-[max(112px,137*var(--u))]" aria-labelledby="thoughts">
          <Title as="h1" id="thoughts" big={84} small={45} className="max-lg:max-w-[calc(300*var(--p))]">
            Verses from the quiet hours
          </Title>
          <p className="mt-[15px] max-w-[560px] lg:mt-3">{ABOUT}</p>
          <p className="mt-3 max-w-[560px] text-[15.5px] leading-[1.4] text-soft lg:mt-3.5 lg:text-[16px]">
            Every wall is a poem, and every stone is one of its lines.
          </p>
          <PoemWalls poems={poems} />
        </Drawing>
      </main>
      <Footer seed={11} />
    </>
  );
}
