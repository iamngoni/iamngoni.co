//
//  iamngoni.dev
//  experience.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The seven jobs in words, with the plan beside them. The wall of the job that is being read is blue. At the end there is a
 * mbira with a key for everything they were done with, and the plan shows where that was.
 */
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Fragment, useState } from "react";
import { JobInside, JobRows } from "~/components/jobs/JobRows";
import { JobsPlan } from "~/components/jobs/JobsPlan";
import { JobText } from "~/components/jobs/JobText";
import { Drawing } from "~/components/pencil/Drawing";
import { Title } from "~/components/pencil/Title";
import { Choice } from "~/components/shell/Choice";
import { Footer } from "~/components/shell/Footer";
import { Mbira } from "~/components/zimbabwe/Mbira";
import { readToday } from "~/lib/content";
import { jobs } from "~/lib/jobs";
import { useRead } from "~/lib/scroll";
import { seo } from "~/lib/seo";
import { about } from "~/lib/site";

const LAST = jobs.length - 1;
/** Everything that is read one after the other. The mbira comes after the jobs. */
const IDS = [...jobs.map(({ id }) => id), "keys"];

export const Route = createFileRoute("/experience")({
  loader: () => readToday(),
  head: () =>
    seo({
      title: "Experience",
      description: about.experience,
      path: "/experience",
      drawn: "The plan of the Great Enclosure in pencil, with a wall for each job. Seven jobs since 2020.",
    }),
  component: Experience,
});

const SMOOTH = { hashScrollIntoView: { behavior: "smooth" } } as const;

function Experience() {
  const today = Route.useLoaderData();
  const go = useNavigate();
  const read = useRead(IDS);
  const [pointed, point] = useState<number>();
  /** The jobs that belong to a key of the mbira. */
  const [played, play] = useState<readonly number[]>();
  const picked = pointed ?? Math.min(read, LAST);
  const chosen = played ?? (pointed === undefined && read > LAST ? [] : [picked]);

  return (
    <>
      <main
        id="page"
        className="px-edge pt-[99px] lg:pt-[max(118px,138*var(--u))] xl:grid xl:grid-cols-[calc(564*var(--u))_minmax(0,604px)]"
      >
        <div>
          <Drawing as="div" bleed={{ left: 32, right: 32 }}>
            <Title as="h1" big={72} small={45} look="dark" lasts={0.7} className="lg:!leading-[1.14]">
              {[{ text: "Seven jobs" }, { text: "since 2020", from: 0.35 }]}
            </Title>
          </Drawing>
          <Drawing
            as="div"
            className="mt-6 lg:mt-8 lg:grid lg:grid-cols-2 lg:items-center lg:gap-x-10 xl:sticky xl:top-[max(16px,50vh-330px)] xl:block"
          >
            <JobsPlan
              today={today}
              picked={chosen}
              from={1}
              stone={1.35}
              words="[data-word]"
              label="A plan of the Great Enclosure at Great Zimbabwe, where each of the seven walls is one job."
              className="mx-auto w-[min(82.4vw,440px)] lg:mx-0 lg:w-full xl:-ml-[calc(41*var(--u))] xl:w-[calc(542*var(--u))]"
              onPoint={point}
              onPress={(job) => void go({ to: "/experience", hash: jobs[job].id, ...SMOOTH })}
            >
              <JobInside index={picked} />
              <ul className="absolute left-[34.1%] top-1/2 hidden -translate-y-1/2 xl:block" aria-label="Jobs">
                {jobs.map((job, i) => (
                  <li key={job.id} data-word className="h-[calc(29*var(--u))] whitespace-nowrap text-[calc(18*var(--u))] leading-[calc(29*var(--u))]">
                    <Choice
                      to="/experience"
                      hash={job.id}
                      {...SMOOTH}
                      className={`ring-focus relative ${chosen.includes(i) ? "here font-bold" : "opens font-semibold"}`}
                      current={i === read && "location"}
                      onPointerEnter={() => point(i)}
                      onPointerLeave={() => point(undefined)}
                    >
                      {job.name}
                    </Choice>
                  </li>
                ))}
              </ul>
            </JobsPlan>
            <div>
              <p className="mt-5 max-w-[300px] text-[16px] leading-[1.45] text-soft xl:mt-6 xl:max-w-[340px]">
                <span className="xl:hidden">
                  Every wall is one job, and time runs once around. Pick one to go to it.
                </span>
                <span className="hidden xl:inline">
                  Pick a name or its wall to go to that job. The blue one is the job you’re reading.
                </span>
              </p>
              <JobRows picked={picked} className="mt-3" />
            </div>
          </Drawing>
        </div>
        <div className="mt-12 max-w-[680px] xl:mt-[calc(28*var(--u))] xl:max-w-none">
          {jobs.map((job, i) => (
            <Fragment key={job.id}>
              {i > 0 && <hr className="guide -mx-1 my-9 h-[5px] border-0 lg:mb-[34px] lg:mt-[45px]" />}
              <JobText job={job} today={today} />
            </Fragment>
          ))}
          <hr className="guide -mx-1 my-9 h-[5px] border-0 lg:mb-[34px] lg:mt-[45px]" />
          <section id="keys" aria-labelledby="keys-name" className="scroll-mt-7 xl:scroll-mt-10">
            <h2 id="keys-name" className="text-[25px] font-bold leading-[1.2] lg:text-[28px]">
              What I work with
            </h2>
            <p className="mt-3">
              Every key of this mbira is something I used in these jobs. The deeper it sounds, the more of them it was part
              of. Press a key to hear it, or pick its name below.
            </p>
            <Mbira today={today} onMean={play} className="mt-6" />
          </section>
        </div>
      </main>
      <Footer seed={11} className="mt-[104px] lg:mt-[130px]" />
    </>
  );
}
