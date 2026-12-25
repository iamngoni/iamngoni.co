//
//  iamngoni.dev
//  SevenJobs.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Seven jobs as the plan of the Great Enclosure. On a wide screen every name stands at its wall. */
import { Link, useNavigate } from "@tanstack/react-router";
import { useState, type CSSProperties } from "react";
import { jobs, shortPeriodOf } from "~/lib/jobs";
import { useWide } from "~/lib/wide";
import { JobInside, JobRows } from "../jobs/JobRows";
import { JobsPlan } from "../jobs/JobsPlan";
import { Drawing } from "../pencil/Drawing";
import { Title } from "../pencil/Title";

/** Where the names stand on the wide layout, in its units, measured from the plan's square. */
const PLACES: Record<string, readonly [number, number]> = {
  toppan: [600, 52],
  merlin: [352, 172],
  africai: [230, 248],
  afriblocks: [108, 352],
  intelliafrica: [246, 468],
  freshideas: [320, 562],
  lads: [230, 756],
};
const SQUARE = 811;

export function SevenJobs({ today }: { today: string }) {
  const go = useNavigate();
  const wide = useWide(1200);
  const [pointed, point] = useState<number>();
  // On a small screen one job is always in the middle of the plan
  const [chosen, choose] = useState(0);
  const inside = pointed ?? chosen;

  return (
    <Drawing
      className="px-edge pt-20 lg:grid lg:grid-cols-[calc(754*var(--u))_minmax(0,1fr)] lg:gap-x-[calc(40*var(--u))] lg:pt-[calc(120*var(--u))]"
      aria-labelledby="jobs"
    >
      <div className="lg:col-start-2 lg:row-start-1 lg:pt-[calc(33*var(--u))]">
        <Title id="jobs" big={64} small={45} lasts={0.7}>
          {[{ text: "Seven jobs", perch: [0, 0.52] }, { text: "since 2020", from: 0.35 }]}
        </Title>
        <p className="mt-[18px] lg:mt-[calc(24*var(--u))]">
          Every wall is one job, and time runs once around the plan. The two I still do stand side by side,
          like the narrow passage at Great Zimbabwe. It leads to the tower, and the tower is today.
        </p>
        <Link to="/experience" className="link reach ring-focus mt-14 hidden lg:inline-block">
          Read about all seven
        </Link>
      </div>
      <JobsPlan
        today={today}
        picked={wide ? pointed : inside}
        words="[data-word]"
        rises
        label="A plan of the Great Enclosure at Great Zimbabwe, where each of the seven walls is one job."
        className="mx-auto mt-8 w-[min(88.3vw,480px)] lg:col-start-1 lg:row-start-1 lg:-ml-[calc(36*var(--u))] lg:mt-0 lg:w-[calc(811*var(--u))]"
        onPoint={point}
        onPress={(job, touch) =>
          touch ? choose(job) : void go({ to: "/experience", hash: jobs[job].id })
        }
      >
        <JobInside index={inside} />
        <ul className="hidden xl:block">
          {jobs.map((job, i) => (
            <li
              key={job.id}
              data-word
              className="absolute text-[max(13px,calc(15*var(--u)))] leading-[1.42] [left:var(--x)] [top:var(--y)]"
              style={placeOf(PLACES[job.id])}
            >
              <Link
                to="/experience"
                hash={job.id}
                className="group ring-focus relative block"
                onPointerEnter={() => point(i)}
                onPointerLeave={() => point(undefined)}
                onFocus={() => point(i)}
                onBlur={() => point(undefined)}
              >
                <span className="opens-late text-[max(15px,calc(17*var(--u)))] font-bold">{job.name}</span>
                <span className="block">{job.title}</span>
                <span className="block text-soft">{shortPeriodOf(job)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </JobsPlan>
      <JobRows picked={inside} className="mt-7 lg:col-span-2 lg:grid lg:grid-cols-2 lg:gap-x-8" />
      <Link to="/experience" className="link reach ring-focus mt-7 lg:hidden">
        Read about all seven
      </Link>
    </Drawing>
  );
}

const placeOf = ([x, y]: readonly [number, number]) =>
  ({ "--x": `${(x / SQUARE) * 100}%`, "--y": `${(y / SQUARE) * 100}%` }) as CSSProperties;
