//
//  iamngoni.dev
//  index.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The home page, from the tower at the top to the wall that is still being built at the end. */
import { createFileRoute } from "@tanstack/react-router";
import { EightBirds } from "~/components/home/EightBirds";
import { End } from "~/components/home/End";
import { Hello } from "~/components/home/Hello";
import { HowIWork } from "~/components/home/HowIWork";
import { LivingBird } from "~/components/home/LivingBird";
import { Opening } from "~/components/home/Opening";
import { Products } from "~/components/home/Products";
import { SevenJobs } from "~/components/home/SevenJobs";
import { Words } from "~/components/home/Words";
import { Bridge } from "~/components/zimbabwe/Bridge";
import { Country } from "~/components/zimbabwe/Country";
import { Falls } from "~/components/zimbabwe/Falls";
import { sum } from "~/lib/activity";
import { readHome } from "~/lib/content";
import { seo } from "~/lib/seo";
import { defaultTitle, homeDescription } from "~/lib/site";
import { partsOf } from "~/lib/wall";

export const Route = createFileRoute("/")({
  loader: () => readHome(),
  staleTime: 600_000,
  head: ({ loaderData }) =>
    seo({ whole: defaultTitle, description: homeDescription(loaderData?.today), path: "/" }),
  component: Home,
});

function Home() {
  const { today, year, posts, poems } = Route.useLoaderData();
  const total = sum(year.counts);
  const [first, last] = partsOf(total);
  return (
    <>
      <main id="page">
        <Opening year={year} part={first} total={total} />
        <Products />
        <HowIWork />
        <Bridge />
        <Hello today={today} />
        <EightBirds />
        <SevenJobs today={today} />
        <Words posts={posts} poems={poems} />
        <End year={year} part={last} />
        <Country poem={poems[0]?.slug} />
      </main>
      <Falls />
      <LivingBird />
    </>
  );
}
