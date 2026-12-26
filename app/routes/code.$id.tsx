//
//  iamngoni.dev
//  code.$id.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** One project: what it is, a look at it, and its last year. The eight apps run on this page. */
import { createFileRoute, notFound } from "@tanstack/react-router";
import { About } from "~/components/project/About";
import { BuiltWith, Highlights, LastYear } from "~/components/project/Details";
import { EmptyBranch } from "~/components/project/EmptyBranch";
import { NextProject, OtherApps } from "~/components/project/Onward";
import { Footer } from "~/components/shell/Footer";
import { plainText, shorten, typographic } from "~/lib/files";
import { nameOf, projectOf } from "~/lib/projects";
import { missing, seo } from "~/lib/seo";

export const Route = createFileRoute("/code/$id")({
  loader: ({ params }) => {
    if (!projectOf(params.id)) throw notFound();
  },
  head: ({ params }) => {
    const project = projectOf(params.id);
    if (!project) return missing("Project not found");
    return seo({
      title: project.title,
      description: shorten(typographic(plainText(project.description)), 200),
      path: `/code/${project.id}`,
      drawn: `The name ${nameOf(project)} on a stone in a dry stone wall, drawn in pencil.`,
    });
  },
  component: Page,
  notFoundComponent: EmptyBranch,
});

function Page() {
  const { id } = Route.useParams();
  const project = projectOf(id)!;
  const { highlights, stack, demo } = project;
  return (
    <>
      {/* A new page for every project: nothing is carried over from the one before */}
      <main id="page" key={id}>
        <About project={project} />
        {highlights?.length ? <Highlights list={highlights} /> : null}
        {stack?.length ? <BuiltWith stack={stack} /> : null}
        <LastYear project={project} />
        {demo ? <OtherApps than={project} /> : <NextProject after={project} />}
      </main>
      <Footer key={`foot of ${id}`} seed={5} />
    </>
  );
}
