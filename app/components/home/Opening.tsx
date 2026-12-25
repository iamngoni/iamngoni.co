//
//  iamngoni.dev
//  Opening.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The first thing on the site: the Conical Tower and the great wall, and the words that belong to it. */
import { Link } from "@tanstack/react-router";
import type { Year } from "~/lib/activity";
import { wallInWords, type Part } from "~/lib/wall";
import type { Place } from "~/pencil/stage";
import { Drawing } from "../pencil/Drawing";
import { Perch } from "../pencil/Perch";
import { Title } from "../pencil/Title";
import { YearWall } from "./YearWall";

/** On a wide screen the tower stands to the right of the words, on a phone below them. */
function fit({ width }: Place) {
  if (width >= 900) {
    const scale = width < 1440 ? width / 1440 : Math.max(1, width / 2000);
    // The words do not get smaller with the page, so on the narrowest ones the scene moves aside a little
    const aside = Math.max(0, 0.22 * (1060 - width));
    return { name: "opening" as const, scale, x: width / 2 - 720 * scale + aside, y: 0 };
  }
  const scale = Math.min(0.9, width / 693);
  return { name: "opening" as const, scale, thin: 0.7, x: 0.585 * width - 1045.7 * scale, y: 0 };
}

export function Opening({ year, part, total }: { year: Year; part: Part; total: number }) {
  return (
    <Drawing
      className="px-edge pt-[99px] lg:h-[calc(1000*var(--scene))] lg:pt-[calc(142*var(--u))]"
      aria-labelledby="talk"
    >
      {/* Only the words are in the way of a pointer, not the room beside them: the stones there answer to it */}
      <div className="pointer-events-none relative z-[1] lg:w-fit [&>*]:pointer-events-auto">
        <Title as="h1" id="talk" big={84} small={44}>
          {[
            { text: "Talk is cheap.", look: "outline", from: 0.05, lasts: 0.36 },
            { text: "Show me the code.", look: "dark", from: 0.28, lasts: 0.58 },
          ]}
        </Title>
        <p className="mt-[18px] max-w-[374px] lg:mt-[calc(47*var(--u))]">{wallInWords(total)}</p>
        <div className="mt-5 flex w-fit items-center gap-7 max-[359px]:gap-4 lg:mt-[35px] lg:gap-8">
          <Link to="/code" className="button ring-focus">
            Show me the code
          </Link>
          <Link to="/experience" className="link reach ring-focus mt-1">
            Experience
          </Link>
        </div>
      </div>
      <YearWall
        year={year}
        part={part}
        scene={fit}
        lasts={3.2}
        className="relative -mx-edge mt-7 h-[calc(100vw*1.373)] max-h-[860px] lg:absolute lg:inset-0 lg:m-0 lg:h-auto lg:max-h-none"
        label="A pencil drawing of the Conical Tower and the Great Enclosure’s outer wall at Great Zimbabwe, with a tree and two aloes."
      >
        {/* The bird sits on top of the tower first. It can also sit on the great wall and in the grass, see fit above */}
        <Perch className="left-[58.5%] top-[min(160px,25.69vw)] lg:left-[calc(50%+326*var(--scene)+max(0px,0.22*(1060px-100vw)))] lg:top-[calc(178*var(--scene))]" />
        <Perch className="left-[calc(58.5%-min(257px,41.2vw))] top-[min(799px,128.1vw)] lg:left-[calc(50%+40*var(--scene)+max(0px,0.22*(1060px-100vw)))] lg:top-[calc(888*var(--scene))]" />
      </YearWall>
    </Drawing>
  );
}
