//
//  iamngoni.dev
//  Hello.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Who this is: a portrait, a few sentences, and what the work is built with as a small wall. */
import { yearsOfWork } from "~/lib/site";
import { Drawing } from "../pencil/Drawing";
import { Perch } from "../pencil/Perch";
import { Stone } from "../pencil/Stone";
import { Title } from "../pencil/Title";
import { Portrait } from "./Portrait";

const BUILT_WITH = ["Flutter", "Rust", "Python", "TypeScript", "React", "PostgreSQL", "Redis", "Docker"];
/** How much of the free room each stone takes, and how dark it is. */
const GROW = [1.5, 1, 1.25, 1.125, 1, 1.625, 1.25, 1.125];
const TONE = [0.32, 0.2, 0.44, 0.26, 0.5, 0.18, 0.36, 0.28];

export function Hello({ today }: { today: string }) {
  return (
    <Drawing
      className="px-edge pt-10 lg:min-h-[calc(888*var(--u))] lg:pb-14 lg:pt-[calc(82*var(--u))]"
      aria-labelledby="hello"
    >
      <Portrait />
      <div className="lg:ml-[calc(714*var(--u))]">
        <Title id="hello" big={64} small={48} className="lg:!leading-[1.1]" lasts={0.7}>
          {[
            { text: "Hi, I’m", lasts: 0.5 },
            { text: "Ngonidzashe", from: 0.3, perch: [0, 0.52] },
            { text: "Mangudya.", from: 0.6 },
          ]}
        </Title>
        <p className="mt-[18px] lg:mt-[calc(30*var(--u))]">
          {yearsOfWork(today)} years building high-performance mobile apps, architecting backend systems, and
          shipping production-ready products across multiple stacks. I work across Flutter, Rust, Python, and
          TypeScript — designing systems that are scalable, reliable, and intentionally engineered.
        </p>
        <ul className="relative mt-9 flex flex-wrap lg:mt-[50px]" aria-label="What I build with">
          <li aria-hidden="true" className="absolute right-[7%] top-0 sm:-right-4 sm:bottom-0 sm:top-auto lg:-right-9">
            <Perch />
          </li>
          {BUILT_WITH.map((name, i) => (
            <Stone
              key={name}
              tone={TONE[i]}
              seed={20 + i}
              from={0.5}
              wait={0.09 * (7 - i)}
              className="flex h-12 items-center justify-center px-[22px] text-[17px] font-semibold lg:h-[50px]"
              style={{ flexGrow: GROW[i] }}
            >
              {name}
            </Stone>
          ))}
        </ul>
      </div>
    </Drawing>
  );
}
