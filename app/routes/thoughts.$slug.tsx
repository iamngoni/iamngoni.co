//
//  iamngoni.dev
//  thoughts.$slug.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** One poem, or the door in front of the one that is not public. */
import { createFileRoute, redirect } from "@tanstack/react-router";
import { Footer } from "~/components/shell/Footer";
import { LockedPoem } from "~/components/words/LockedPoem";
import { Poem, PoemBefore } from "~/components/words/Poem";
import { Evening } from "~/components/zimbabwe/Evening";
import { readPoem } from "~/lib/content";
import { missing, seo } from "~/lib/seo";

/** Poems that had another name once. */
const RENAMED: Record<string, string> = { mothers: "trust-on-loan" };

export const Route = createFileRoute("/thoughts/$slug")({
  beforeLoad: ({ params }) => {
    const now = RENAMED[params.slug];
    if (now) throw redirect({ href: `/thoughts/${now}`, statusCode: 301 });
  },
  loader: ({ params }) => readPoem({ data: params.slug }),
  head: ({ loaderData }) => {
    if (!loaderData) return missing("Poem not found");
    const { slug, title, description, date, image, locked } = loaderData.poem;
    return seo({
      title,
      description,
      path: `/thoughts/${slug}`,
      image,
      drawn: locked ? undefined : `${title}. Beside it a dry stone wall in front of the moon, drawn in pencil.`,
      article: { date },
      hidden: locked !== undefined,
    });
  },
  component: Page,
});

function Page() {
  const { poem, before } = Route.useLoaderData();
  return (
    <>
      {/* A new page for every poem: nothing is carried over from the one before */}
      <main id="page" key={poem.slug}>
        {poem.locked ? <LockedPoem poem={poem} locked={poem.locked} /> : <Poem poem={poem} />}
        {!poem.locked && <Evening className="mt-14 lg:mt-[calc(60*var(--u))]" />}
        {before && <PoemBefore poem={before} />}
      </main>
      <Footer key={`foot of ${poem.slug}`} seed={13} />
    </>
  );
}
