//
//  iamngoni.dev
//  Details.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** What a project does, what it is built with, and its last 52 weeks. Projects only show what they have. */
import type { CSSProperties } from "react";
import { weeksOf, weekStart, yearInWords } from "~/lib/activity";
import { addDays } from "~/lib/dates";
import type { Project } from "~/lib/projects";
import { toothHeight } from "~/pencil/measure";
import { Drawing } from "../pencil/Drawing";
import { Stone } from "../pencil/Stone";
import { Title } from "../pencil/Title";
import { Months, WeekBand } from "../pencil/WeekBand";

export function Highlights({ list }: { list: readonly string[] }) {
  return (
    <section
      aria-label="What it does"
      className="mt-[42px] px-edge lg:mt-[calc(146*var(--u))]"
    >
      <ul className="chevrons grid gap-y-3.5 lg:grid-cols-3 lg:gap-x-[calc(60*var(--u))]">
        {list.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
    </section>
  );
}

export function BuiltWith({ stack }: { stack: readonly string[] }) {
  return (
    <Drawing
      className="mt-9 px-edge lg:mt-[calc(88*var(--u))] lg:flex lg:items-start"
      aria-labelledby="built-with"
    >
      <h2 id="built-with" className="font-semibold lg:w-[114px] lg:shrink-0 lg:pt-[15px]">
        Built with
      </h2>
      <ul className="mt-3 flex flex-wrap lg:mt-0">
        {stack.map((name, i) => (
          <Stone
            key={name}
            seed={30 + i}
            tone={0.18 + 0.12 * ((i * 2) % 3)}
            from={0.12 * i}
            className="flex h-12 grow items-center justify-center whitespace-nowrap px-[22px] text-[16.5px] font-semibold lg:h-[54px] lg:grow-0 lg:text-[17px]"
          >
            {name}
          </Stone>
        ))}
        <li aria-hidden="true" className="grow-[1.4] lg:hidden" />
      </ul>
    </Drawing>
  );
}

/** How much higher the weeks stand here than on the home page, on a wide screen and on a phone. */
const HIGH = [2.5, 1.35] as const;
/**
 * As much room above the band as its highest week needs. The band itself is drawn smaller on a phone, and
 * where a wide page gets narrower its weeks shrink more slowly than everything else, see `sizeOf`.
 */
const roomFor = (weeks: readonly number[]) => {
  const highest = toothHeight(Math.max(...weeks));
  return { "--wide": HIGH[0] * highest, "--phone": 67 + 0.62 * HIGH[1] * highest } as CSSProperties;
};

export function LastYear({ project: { id, title, github } }: { project: Project }) {
  const weeks = weeksOf(id);
  if (!weeks) return null;
  /** The commits of a week, when everybody may read the code. */
  const commits = (week?: number) => {
    if (week === undefined || !github) return undefined;
    const from = weekStart(week);
    return `${github}/commits?since=${from}&until=${addDays(from, 6)}`;
  };
  return (
    <Drawing className="mt-[76px] px-edge lg:mt-[calc(100*var(--u))]" aria-labelledby="weeks">
      <Title id="weeks" big={64} small={45} className="max-lg:max-w-[calc(300*var(--p))]">
        {`${title}’s last 52 weeks`}
      </Title>
      <p className="mt-3.5 max-w-[400px] [text-wrap:balance] lg:mt-[11px] lg:max-w-[440px]">{yearInWords(weeks)}</p>
      <WeekBand
        project={id}
        name={title}
        high={HIGH}
        className="mt-3 h-[calc(var(--phone)*1px)] lg:h-[calc(18px+var(--wide)*(0.42px+0.58*var(--u)))]"
        style={roomFor(weeks)}
        lasts={1.8}
        way={commits}
        does="see them on GitHub"
      />
      <Months />
    </Drawing>
  );
}
