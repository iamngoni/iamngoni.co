//
//  iamngoni.dev
//  HowIWork.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Six steps from a note to a release: the old stairs down from the hill, built out of the tools for each step. */
import { Link } from "@tanstack/react-router";
import { useRef, type CSSProperties } from "react";
import { machines, steps, type Step, type Tool } from "~/lib/steps";
import { MACHINES } from "~/pencil/makers/machines";
import type { StairsPlan } from "~/pencil/makers/stairs";
import type { Place } from "~/pencil/stage";
import { wordsIn } from "~/pencil/type";
import { Art, Attach, Drawing } from "../pencil/Drawing";
import { Perch } from "../pencil/Perch";
import { usePointed, useStone } from "../pencil/Stone";
import { Title } from "../pencil/Title";

/** From this width on the stairs are seen from the side. */
const WIDE = 1200;
const COURSE = 15;

export function HowIWork() {
  const stairs = useRef<HTMLDivElement>(null);
  let stones = 0;
  return (
    <Drawing className="px-edge pb-7 pt-20 lg:pt-[calc(126*var(--u))] xl:grid" aria-labelledby="work">
      <div className="xl:z-[1] xl:col-start-1 xl:row-start-1 xl:ml-[calc(660*var(--u))] xl:self-start">
        <Title id="work" big={64} small={45} perch={[0, 0.74]}>
          How I work
        </Title>
        <p className="mt-2.5 max-w-[360px] text-[16px] text-soft lg:mt-3 lg:max-w-[480px] lg:text-[17px]">
          Six steps from a note to a release, down the old stairs of the hill at Great Zimbabwe. Each stone is a
          tool I use every day, and the five dark ones I built myself.
        </p>
      </div>
      <div ref={stairs} className="relative mt-5 xl:col-start-1 xl:row-start-1 xl:mt-6">
        <Attach to={stairs} pieces={[{ part: "stairs", options: fromTheSide, seed: 310, lasts: 1.8, scroll: [0.9, 0.05] }]} />
        <ol className="xl:grid xl:h-[622px] xl:grid-cols-[196fr_140fr_256fr_226fr_172fr_178fr]">
          {steps.map((step, i) => {
            const first = stones;
            stones += step.tools.length;
            return <Stair key={step.title} step={step} number={i} first={first} />;
          })}
        </ol>
        <Machines />
      </div>
    </Drawing>
  );
}

/** One step: its name on top, and its tools as the stones it is built of. */
function Stair({ step: { title, tools }, number, first }: { step: Step; number: number; first: number }) {
  const ref = useRef<HTMLLIElement>(null);
  return (
    <li
      ref={ref}
      data-stair
      className="relative xl:mt-[calc(var(--step)*75px)]"
      style={{ "--step": number } as CSSProperties}
    >
      <Attach to={ref} pieces={[{ part: "stairs", options: fromTheFront, seed: 320 + number, lasts: 0.9, scroll: [0.9, 0.66] }]} />
      <h3
        className={`pb-[15px] pt-7 text-[26px] font-bold leading-[1.25] xl:h-[52px] xl:whitespace-nowrap xl:pb-0 xl:pt-0 ${number ? "xl:pl-7" : ""}`}
      >
        {title}
      </h3>
      <div className="relative">
        <Perch className={PERCHES[number]} />
      </div>
      <ul className="flex flex-wrap" aria-label={`Tools to ${title.toLowerCase()}`}>
        {tools.map((tool, i) => (
          <ToolStone key={tool.name} tool={tool} number={first + i} />
        ))}
      </ul>
    </li>
  );
}

/** Where the bird can sit on each step. From the side it needs a step that is long enough. */
const PERCHES = [
  "right-[17%] xl:right-auto xl:-left-14",
  "right-[42%] xl:hidden",
  "right-[14%] xl:right-7",
  "right-[36%] xl:right-7",
  "right-[16%] xl:hidden",
  "right-[40%] xl:right-7",
];

/** How far each stone is moved to the right, so that no two joints are in one line. */
const ASIDE = [26, 14, 9, 0, 0, 0, 16, 0, 13, 4, 0, 18, 6, 14, 10, 20, 5];

function ToolStone({ tool: { name, does, own }, number }: { tool: Tool; number: number }) {
  const ref = useRef<HTMLLIElement>(null);
  const [on, pointed] = usePointed();
  useStone(ref, { tone: own ? 0.62 : 0.16 + 0.05 * (number % 4), full: Boolean(own), seed: 340 + number, scroll: [0.92, 0.8] }, on);
  return (
    <li
      ref={ref}
      data-named
      className="relative flex h-[60px] flex-col items-center justify-center whitespace-nowrap px-[11px] text-center max-xl:px-3"
      style={{ marginLeft: ASIDE[number % ASIDE.length] }}
      {...(own && pointed)}
    >
      <span className="text-[17px] font-semibold leading-[1.25]">
        {own ? (
          <Link to="/code/$id" params={{ id: own }} className="whole ring-focus" aria-label={`${name}, ${does}. I built this one.`}>
            <span className="opens near">{name}</span>
          </Link>
        ) : (
          name
        )}
      </span>
      <span className={`text-[15px] leading-[1.3] ${own ? "mt-0.5" : "text-soft"}`}>{does}</span>
    </li>
  );
}

/** All three are drawn in the same size, so the highest one says how big that is. */
const HIGHEST = Math.max(...Object.values(MACHINES).map(([, high]) => high));

/** What all of it runs on, on a shelf in the wall. */
function Machines() {
  const ref = useRef<HTMLUListElement>(null);
  return (
    <ul
      ref={ref}
      data-machines
      aria-label="The machines"
      className="relative mt-[52px] grid grid-cols-[1fr_minmax(0,96px)_1fr] gap-x-2 pl-4 pr-1 pt-7 text-center max-[359px]:gap-x-1 sm:grid-cols-[1fr_120px_1fr] sm:gap-x-6 sm:px-6 xl:absolute xl:bottom-0 xl:left-0 xl:mt-0 xl:h-[195px] xl:w-[calc(560*var(--u))] xl:grid-cols-[1fr_104px_1fr] xl:content-end xl:gap-x-2 xl:pl-5 xl:pr-2 xl:pt-0"
    >
      <Attach to={ref} pieces={[{ part: "stairs", options: aroundTheMachines, seed: 330, lasts: 0.9, scroll: [0.94, 0.7] }]} />
      {machines.map(({ machine, name, does }, i) => {
        const [wide] = MACHINES[machine];
        return (
          <li key={machine} className="pb-2">
            <Art
              className="h-[calc(80*var(--p))] xl:h-[calc(120*var(--u))]"
              ground
              pieces={[
                {
                  part: "machine",
                  seed: 90 + i,
                  options: ({ width, height }) => ({ machine, scale: Math.min(width / wide, height / HIGHEST), x: width / 2, ground: height - 1 }),
                  lasts: 1.1,
                  scroll: [0.86, 0.66],
                },
              ]}
            />
            <p className="mt-[17px] text-[15px] font-semibold leading-[1.3] [text-wrap:balance] max-[359px]:text-[13px] sm:text-[16px]">
              {name}
            </p>
            <p className="text-[14px] leading-[1.35] text-soft max-[359px]:text-[13px]">{does}</p>
          </li>
        );
      })}
    </ul>
  );
}

const boxesOf = ({ element, boxOf }: Place, selector: string) => [...element.querySelectorAll(selector)].map((found) => boxOf(found));

/** All six steps as one wall, on a wide page. */
function fromTheSide(place: Place): StairsPlan | null {
  const { element, room, height, boxOf } = place;
  if (room < WIDE) return null;
  const [left, , right] = boxOf(element.closest(".drawing")!);
  const [niche] = boxesOf(place, "[data-machines]");
  const [shelf] = boxesOf(place, "[data-machines] [data-ground]");
  return {
    paper: [left, right],
    steps: [...element.querySelectorAll("[data-stair]")].map((stair, i) => {
      const [x0, , x1] = boxOf(stair);
      const [, top] = boxOf(stair.querySelector("ul")!);
      return [i ? x0 : left - 60, x1, top] as const;
    }),
    ground: height,
    course: COURSE,
    named: boxesOf(place, "[data-named]"),
    niche,
    shelf: shelf[3],
    deep: [18, -11],
  };
}

/** One step on a narrow page: it goes on past both edges of the paper. */
function fromTheFront(place: Place): StairsPlan | null {
  const { element, room, height, boxOf } = place;
  if (room >= WIDE) return null;
  const [left, , right] = boxOf(element.closest(".drawing")!);
  const [, top] = boxOf(element.querySelector("ul")!);
  return {
    paper: [left, right],
    steps: [[left - 40, right + 40, top]],
    ground: height,
    course: COURSE,
    named: boxesOf(place, "[data-named]"),
    tread: {
      back: 0,
      words: wordsIn({ ...place, element: element.querySelector("h3")! }),
      first: !element.previousElementSibling,
    },
  };
}

/** The wall with the shelf in it, below the last step of a narrow page. */
function aroundTheMachines(place: Place): StairsPlan | null {
  const { element, room, width, height, boxOf } = place;
  if (room >= WIDE) return null;
  const [left, , right] = boxOf(element.closest(".drawing")!);
  const [shelf] = boxesOf(place, "[data-ground]");
  return {
    paper: [left, right],
    steps: [[left - 40, right + 40, height - COURSE * Math.ceil((height + 2.6 * COURSE) / COURSE)]],
    ground: height,
    course: COURSE,
    named: [],
    niche: [0, 0, width, height],
    shelf: shelf[3],
  };
}
