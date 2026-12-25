//
//  iamngoni.dev
//  End.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The wall goes on with the rest of the year, and then only as an idea in blue. The bird sits on today. */
import type { Year } from "~/lib/activity";
import type { Part } from "~/lib/wall";
import type { Place } from "~/pencil/stage";
import { Drawing } from "../pencil/Drawing";
import { Title } from "../pencil/Title";
import { Contact } from "../shell/Contact";
import { YearWall } from "./YearWall";

export function End({ year, part }: { year: Year; part: Part }) {
  const laid = part.stones;
  const scene = ({ width }: Place) => {
    if (width >= 900) {
      const scale = width < 1440 ? width / 1440 : Math.max(1, width / 2000);
      return { name: "closing" as const, laid, scale, x: width / 2 - 720 * scale, y: 0 };
    }
    // It grows as long as the room for it does, see --p in global.css: the links stand right below
    const scale = (0.6 * Math.min(width, 560)) / 402;
    return { name: "closing" as const, laid, scale, thin: 0.72, x: -470 * scale, y: 30 };
  };
  // Where nothing moves the living bird stays on its tower, so there is one here as well
  const eagle = ({ width }: Place) => {
    if (width < 720 || !matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
    const flying = { yaw: 31, pitch: 8, bank: 3, lift: 34, bend: -8, fold: 10 };
    if (width < 900) return { x: width - 118, y: 84, size: 104, ...flying };
    const u = Math.min(1, width / 1440);
    return { x: width / 2 + 388 * u, y: 172 * u, size: 134 * u, ...flying };
  };
  return (
    <Drawing as="footer" className="px-edge pb-[52px] pt-20 lg:pt-[calc(120*var(--u))]" aria-labelledby="end">
      <div className="relative h-[calc(560*var(--p))] pt-2 lg:h-[calc(832*var(--scene))] lg:pt-[calc(42*var(--u))]">
        <YearWall
          year={year}
          part={part}
          scene={scene}
          lasts={3}
          scroll={[0.92, 0.16]}
          perch
          also={[{ part: "eagle", options: eagle, from: 2.4, lasts: 0.8 }]}
          className="absolute -inset-x-edge top-0 h-[calc(580*var(--p))] lg:h-[calc(840*var(--scene))]"
          label="A pencil drawing of the great wall. It is finished on the left; to the right it goes on as an outline in blue."
        />
        <div className="relative w-fit">
          <Title id="end" big={76} small={38} look="dark" lasts={0.8} className="lg:!leading-[1.13]">
            {[{ text: "Building the future,", perch: [1, 0.52] }, { text: "one commit at a time", from: 0.4 }]}
          </Title>
        </div>
      </div>
      <Contact className="!px-0" />
    </Drawing>
  );
}
