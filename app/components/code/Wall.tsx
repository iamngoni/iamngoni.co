//
//  iamngoni.dev
//  Wall.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Every project as a stone of one dry stone wall, the oldest at the bottom. On a wide screen a course
 * is as long as the wall and its stones share the room; on a phone a course has one or two stones, and
 * a filter takes the others away instead of leaving a trace of them.
 */
import { Link } from "@tanstack/react-router";
import { useRef, type CSSProperties } from "react";
import { inFilter, kindOf, mixed, nameOf, periodsOf, projects, type Filter, type Project } from "~/lib/projects";
import { Art, Drawing } from "../pencil/Drawing";
import { usePointed, useStone } from "../pencil/Stone";

const PERIODS = periodsOf(projects);
const HIGHEST = Math.max(...projects.map(({ course }) => course));

/** The same uneven numbers on every visit, from 0 to 1. Rounded, because browsers differ in the last digits. */
const chance = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return Math.round((x - Math.floor(x)) * 1000) / 1000;
};

export function Wall({ filter }: { filter: Filter }) {
  return (
    <Drawing className="px-edge pb-10 pt-[34px] lg:pt-[52px]" aria-label="All projects">
      {PERIODS.map(({ label, courses }, p) => {
        const all = courses.flat();
        const order = mixed(all.filter((project) => inFilter(project, filter)));
        return (
          <section
            key={label}
            aria-label={label}
            className={`relative mb-[34px] lg:mb-0 lg:grid lg:grid-cols-[104px_minmax(0,1fr)] ${order.length ? "" : "max-lg:hidden"}`}
          >
            <h2 className="mb-1.5 text-[15px] leading-[1.45] text-soft lg:mb-0 lg:pt-[9px]">{label}</h2>
            <Line className="max-lg:top-[28px]" />
            <ul className="flex flex-wrap">
              {courses.map((course, c) => [
                ...course.map((project) => (
                  <ProjectStone
                    key={project.id}
                    project={project}
                    gone={!inFilter(project, filter)}
                    darker={filter !== "all"}
                    order={order.indexOf(project)}
                  />
                )),
                p + c === 0 && <NextOne key="next" away={filter !== "all"} />,
                <li key={`end of ${c}`} className="hidden h-0 basis-full lg:block" aria-hidden="true" />,
              ])}
            </ul>
            {p === PERIODS.length - 1 ? (
              <Line className="max-lg:hidden" ground />
            ) : null}
            <Line className="top-full lg:hidden" ground />
          </section>
        );
      })}
    </Drawing>
  );
}

/** The blue line on which a time begins, and the ground with its grass. */
function Line({ className, ground = false }: { className: string; ground?: boolean }) {
  return (
    <Art
      className={`absolute inset-x-0 h-px ${ground ? "top-full" : "top-0"} ${className}`}
      pieces={[
        {
          part: "ground",
          lasts: ground ? 1.4 : 0.8,
          options: ({ width, room }) => ({
            y: 0,
            press: 0.5,
            past: room < 900 ? 11 : 6,
            ...(ground && {
              from: room < 900 ? 0 : 88,
              to: width + (room < 900 ? 0 : 16),
              grass: room < 900 ? 2.4 : 4.4,
              tall: room < 900 ? ([4, 11] as const) : ([6, 18] as const),
              shade: room < 900 ? 0 : 4,
            }),
          }),
        },
      ]}
    />
  );
}

interface StoneProps {
  project: Project;
  gone: boolean;
  darker: boolean;
  /** Its place on a phone. */
  order: number;
}

function ProjectStone({ project, gone, darker, order }: StoneProps) {
  const { id, course, featured, say } = project;
  const ref = useRef<HTMLLIElement>(null);
  const [pointed, pointing] = usePointed();
  const n = projects.indexOf(project);
  useStone(
    ref,
    {
      seed: n + 1,
      tone: 0.12 + 0.5 * chance(n) + (darker ? 0.3 : 0),
      from: 0.25 + 0.09 * (course - 1) + 0.05 * chance(n + 50),
      gone,
    },
    pointed,
  );
  // Never less than 1, or a stone that is alone in its course would leave a hole beside it
  const grow = 1 + 2 * chance(n + 100);
  // The narrowest wide screens (up to 989) get smaller words, so that the courses still fit

  return (
    <li
      ref={ref}
      inert={gone}
      className={`order-[--order] lg:order-none lg:h-[78px] lg:basis-auto ${gone ? "max-lg:hidden" : ""} ${
        featured ? "basis-full" : "h-16 basis-[38%]"
      }`}
      style={{ "--order": order, flexGrow: grow } as CSSProperties}
      {...pointing}
    >
      <Link
        to="/code/$id"
        params={{ id }}
        className={`ring-focus relative flex h-full flex-col justify-center px-3.5 leading-[1.3] outline-none lg:min-h-0 lg:whitespace-nowrap lg:px-[15px] lg:max-[1299px]:px-3 lg:max-[989px]:px-[9px] ${
          featured ? "min-h-[82px] py-2 lg:py-0" : "whitespace-nowrap"
        } ${gone ? "text-faint" : ""}`}
      >
        <span
          className={
            featured
              ? "text-[20px] font-bold lg:max-[989px]:text-[19px]"
              : "text-[16.5px] font-semibold lg:text-[17px] lg:max-[989px]:text-[16px]"
          }
        >
          {nameOf(project)}
        </span>
        <span className={`text-[15px] lg:max-[989px]:text-[14px] ${gone ? "" : "text-soft"}`}>{featured ? say : kindOf(project)}</span>
      </Link>
    </li>
  );
}

/** The place that is kept free on top of the wall. */
function NextOne({ away }: { away: boolean }) {
  const ref = useRef<HTMLLIElement>(null);
  useStone(ref, { tone: 0.35, seed: 99, from: 0.25 + 0.09 * HIGHEST, next: true });
  return (
    <li
      ref={ref}
      className={`-order-1 mr-[calc(100%-168px)] flex h-16 w-[168px] items-center pl-4 text-[15px] text-soft lg:mr-[calc(100%-141px)] lg:h-[78px] lg:w-[141px] lg:pl-[18px] xl:order-none xl:mr-[49px] ${away ? "max-lg:hidden" : ""}`}
    >
      The next one
    </li>
  );
}
