//
//  iamngoni.dev
//  code.index.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** All projects. A filter is part of the address, so it can be shared, but search engines only keep one page. */
import { createFileRoute } from "@tanstack/react-router";
import { Filters } from "~/components/code/Filters";
import { Tree } from "~/components/code/Tree";
import { Wall } from "~/components/code/Wall";
import { Drawing } from "~/components/pencil/Drawing";
import { Title } from "~/components/pencil/Title";
import { Footer } from "~/components/shell/Footer";
import { aboutProjects, inFilter, isFilter, liveCount, projects, type Filter } from "~/lib/projects";
import { seo } from "~/lib/seo";
import { apps } from "~/lib/site";

export const Route = createFileRoute("/code/")({
  validateSearch: ({ type }: Record<string, unknown>): { type?: Filter } =>
    isFilter(type) && type !== "all" ? { type } : {},
  head: () =>
    seo({
      title: "Code",
      description: aboutProjects,
      path: "/code",
      drawn: "A dry stone wall in pencil, with the next stone still in blue. Show me the code.",
    }),
  component: Code,
});

function Code() {
  const { type: filter = "all" } = Route.useSearch();
  const shown = projects.filter((project) => inFilter(project, filter)).length;
  return (
    <>
      <main id="page">
        <Drawing
          className="px-edge pt-[99px] lg:min-h-[calc(612*var(--u))] lg:pt-[max(112px,137*var(--u))]"
          aria-labelledby="code"
        >
          <Title as="h1" id="code" big={84} small={45} look="dark" className="max-lg:max-w-[calc(300*var(--p))]">
            Show me the code
          </Title>
          <p className="mt-4 max-w-[452px] lg:mt-3">
            {projects.length} projects, {liveCount} of them live or in stores. Each one is a branch of this tree and a
            stone in the wall below. The ones with fruit are featured.
          </p>
          <p className="mt-3.5 text-[17px] lg:text-[18px]">
            <a href={apps} className="link reach ring-focus">
              Visit my apps
            </a>
          </p>
          <Tree
            filter={filter}
            className="relative -mx-edge mt-4 lg:absolute lg:right-[calc(var(--edge)-136*var(--u))] lg:top-[calc(58*var(--u))] lg:mx-0 lg:mt-0 lg:w-[calc(652*var(--u))]"
          />
          <div className="mt-6 pb-3 lg:mt-10 lg:max-w-[calc(560*var(--u))]">
            <Filters chosen={filter} />
          </div>
          <p className="sr-only" role="status">
            {shown} of {projects.length} projects shown
          </p>
        </Drawing>
        <Wall filter={filter} />
      </main>
      <Footer seed={5} />
    </>
  );
}
