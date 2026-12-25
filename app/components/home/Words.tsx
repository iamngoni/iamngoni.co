//
//  iamngoni.dev
//  Words.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Writing and poems, on either side of the narrow passage. */
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { shortDate } from "~/lib/dates";
import type { Place } from "~/pencil/stage";
import { Art, Drawing } from "../pencil/Drawing";
import { Perch } from "../pencil/Perch";
import { Title } from "../pencil/Title";

interface WordsProps {
  posts: readonly { slug: string; title: string; date: string; minutes: number }[];
  poems: readonly { slug: string; title: string; opening: readonly string[] }[];
}

const passage = ({ width }: Place) => {
  const scale = width / 400;
  return { scale, thin: scale < 0.95 ? 0.94 : 1, x: 0, y: 0 };
};

export function Words({ posts, poems }: WordsProps) {
  return (
    <Drawing
      className="px-edge pt-20 lg:grid lg:grid-cols-[calc(368*var(--u))_calc(400*var(--u))_minmax(0,1fr)] lg:pt-[calc(110*var(--u))]"
      aria-label="Writing and poems"
    >
      <Side id="notes" lines={["Notes from", "the build log"]} more={["/blog", "Read the build log"]}>
        {posts.map(({ slug, title, date, minutes }) => (
          <li key={slug}>
            <h3 className="max-w-[310px] text-[19px] font-semibold leading-[1.3] [text-wrap:balance] max-lg:max-w-none">
              <Link to="/blog/$slug" params={{ slug }} className="opens ring-focus relative">
                {title}
              </Link>
            </h3>
            <p className="mt-1 text-[15px] text-soft">
              {shortDate(date)}, {minutes} minutes
            </p>
          </li>
        ))}
      </Side>
      <Art
        className="relative mx-auto mb-[68px] mt-8 h-[calc(560*var(--p))] w-[calc(360*var(--p))] lg:my-0 lg:mt-[calc(20*var(--u))] lg:h-[calc(660*var(--u))] lg:w-full"
        label="A pencil drawing of the narrow passage between two high walls at Great Zimbabwe."
        pieces={[{ part: "passage", options: passage, lasts: 2.4 }]}
      >
        <Perch className="left-[10%] top-[4%]" />
        <Perch className="left-[52%] top-[96%]" />
      </Art>
      <Side
        id="verses"
        lines={["Verses from", "the quiet hours"]}
        more={["/thoughts", "Read Intrusive Thoughts"]}
        className="lg:pl-[calc(40*var(--u))]"
      >
        {poems.map(({ slug, title, opening }) => (
          <li key={slug}>
            <h3 className="text-[19px] font-semibold leading-[1.3] [text-wrap:balance]">
              <Link to="/thoughts/$slug" params={{ slug }} className="opens ring-focus relative">
                {title}
              </Link>
            </h3>
            <p className="mt-1 text-[16px] leading-[1.4] text-soft">
              {opening.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </p>
          </li>
        ))}
      </Side>
    </Drawing>
  );
}

interface SideProps {
  id: string;
  lines: readonly [string, string];
  more: readonly ["/blog" | "/thoughts", string];
  className?: string;
  children: ReactNode;
}

function Side({ id, lines: [first, second], more: [to, label], className = "", children }: SideProps) {
  return (
    <section aria-labelledby={id} className={`flex flex-col ${className}`}>
      <Title id={id} big={48} small={45} lasts={0.7}>
        {[{ text: first, perch: [0, 0.52] }, { text: second, from: 0.35 }]}
      </Title>
      <ul className="mt-7 space-y-[22px] lg:mt-[calc(38*var(--u))] lg:min-h-[calc(414*var(--u))] lg:pb-7 lg:max-xl:flex-1">{children}</ul>
      <div className="mt-7 lg:mt-3">
        <Link to={to} className="link reach ring-focus">
          {label}
        </Link>
      </div>
    </section>
  );
}
