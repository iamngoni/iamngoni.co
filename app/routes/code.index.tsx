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
import { Wall } from "~/components/code/Wall";
import { Drawing } from "~/components/pencil/Drawing";
import { Title } from "~/components/pencil/Title";
import { Footer } from "~/components/shell/Footer";
import { inFilter, isFilter, liveCount, projects, type Filter } from "~/lib/projects";
import { seo } from "~/lib/seo";
import { apps } from "~/lib/site";

export const Route = createFileRoute("/code/")({
  validateSearch: ({ type }: Record<string, unknown>): { type?: Filter } =>
    isFilter(type) && type !== "all" ? { type } : {},
  head: () =>
    seo({
      title: "Code",
      description: `${projects.length} projects by Ngonidzashe Mangudya: apps, services, tools and libraries in Rust, Flutter, Swift and TypeScript, ${liveCount} of them live or in stores.`,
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
        <Drawing className="px-edge pt-[99px] lg:pt-[max(112px,137*var(--u))]" aria-labelledby="code">
          <Title as="h1" id="code" big={84} small={45} look="dark" className="max-lg:max-w-[calc(300*var(--p))]">
            Show me the code
          </Title>
          <div className="mt-4 lg:mt-3 lg:flex lg:items-baseline lg:justify-between">
            <p className="max-w-[452px]">
              {projects.length} projects, {liveCount} of them live or in stores. Every stone is one, and the
              oldest are at the bottom.
            </p>
            <a href={apps} className="link reach ring-focus mt-3.5 text-[17px] lg:mt-0 lg:text-[18px]">
              Visit my apps
            </a>
          </div>
          <div className="mt-7 pb-3 lg:mt-9">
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
