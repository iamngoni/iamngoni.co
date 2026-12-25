//
//  iamngoni.dev
//  SixProjects.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Six projects with their year, drawn as the chevron pattern on top of the great wall. */
import { Link } from "@tanstack/react-router";
import { projectOf, projects } from "~/lib/projects";
import { Drawing } from "../pencil/Drawing";
import { Title } from "../pencil/Title";
import { Months, WeekBand } from "../pencil/WeekBand";

const SHOWN = ["kanso", "dueo", "otis", "rerout", "heimdall", "shipit"].map((id) => projectOf(id)!);

export function SixProjects() {
  return (
    <Drawing className="px-edge pt-20 lg:pt-[calc(33*var(--u))]" aria-labelledby="projects">
      <div className="lg:flex lg:items-baseline lg:justify-between">
        <Title id="projects" big={64} small={45}>
          {`${projects.length} projects`}
        </Title>
        <Link to="/code" className="link reach ring-focus hidden lg:inline-block">
          Open the full list
        </Link>
      </div>
      <p className="mt-2.5 max-w-[340px] text-[16px] text-soft lg:mt-3 lg:max-w-[476px] lg:text-[17px]">
        Here are six of them. The zigzag is the last 52 weeks: the higher it climbs, the more I committed.
      </p>
      <ul className="mt-8 lg:mt-[calc(26*var(--u))]">
        {SHOWN.map(({ id, title, say }, i) => (
          <li
            key={id}
            className="h-[146px] lg:grid lg:h-[max(110px,calc(118*var(--u)))] lg:grid-cols-[236px_minmax(0,1fr)] lg:gap-x-[calc(58.4*var(--u))]"
          >
            <div className="lg:pt-2.5">
              <h3 className="text-[25px] font-bold leading-[1.2] lg:text-[30px]">
                <Link to="/code/$id" params={{ id }} className="opens ring-focus relative">
                  {title}
                </Link>
              </h3>
              <p className="mt-1 max-w-[190px] text-[15.5px] leading-[1.36] text-soft [text-wrap:balance] lg:max-w-[204px] lg:text-[16px]">
                {say}
              </p>
            </div>
            <WeekBand
              project={id}
              name={title}
              className="-mt-[26px] h-[60px] lg:mt-0 lg:h-[75px]"
              from={0.1 * i}
              seed={60 + i}
              way={() => `/code/${id}`}
              does={`open ${title}`}
            />
          </li>
        ))}
      </ul>
      <Months className="-mt-10 lg:-mt-[calc(max(110px,118*var(--u))-75px)] lg:ml-[calc(236px+58.4*var(--u))]" />
      <Link to="/code" className="link reach ring-focus mt-8 lg:hidden">
        Open the full list
      </Link>
    </Drawing>
  );
}
