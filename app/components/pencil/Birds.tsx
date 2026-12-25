//
//  iamngoni.dev
//  Birds.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The stone birds of Great Zimbabwe in a row. Each carries the name of an app and leads to it. */
import { Link } from "@tanstack/react-router";
import { useRef } from "react";
import { birdOf } from "~/lib/demos";
import { nameOf, type Project } from "~/lib/projects";
import type { Place } from "~/pencil/stage";
import { Art, Attach } from "./Drawing";
import { groundsIn } from "./grounds";
import { HEADS } from "./heads";
import { Perch } from "./Perch";

/** The room one bird needs at full size: how far to the next one, and how high the highest stands. */
const PITCH = 147;
const HIGH = 392;

const grounds = (place: Place) => {
  const past = place.room < 900 ? 14 : 8;
  return { lines: groundsIn(place).map(({ y, from, to }) => [from - past, y, to + past, y]) };
};

interface BirdsProps {
  apps: readonly Project[];
  className?: string;
  /** Classes for the height of the row on a wide screen, when it is not to be as high as it could be. */
  room?: string;
  from?: number;
  /** The living bird may sit on some of them. */
  perch?: boolean;
}

export function Birds({ apps, className = "", room = "", from = 0, perch }: BirdsProps) {
  const list = useRef<HTMLUListElement>(null);
  return (
    <ul ref={list} className={`grid grid-cols-4 gap-y-4 ${className}`}>
      <Attach to={list} pieces={[{ part: "leads", options: grounds, from, lasts: 0.8 }]} />
      {apps.map((app, i) => (
        <li key={app.id} className="text-center">
          <Link to="/code/$id" params={{ id: app.id }} className="group ring-focus relative block">
            <Art
              ground
              className={room ? `aspect-[147/392] lg:aspect-auto ${room}` : "aspect-[147/392]"}
              pieces={[
                {
                  part: "bird",
                  seed: 80 + birdOf(app.id),
                  from: from + 0.09 * i,
                  lasts: 1.5,
                  options: ({ width, height }) => {
                    const scale = Math.min(1, width / PITCH, height / HIGH);
                    const thin = scale < 0.9 ? Math.max(0.7, scale ** 0.58) : 1;
                    return { index: birdOf(app.id), x: width / 2, ground: height, scale, thin };
                  },
                },
              ]}
            >
              {perch && HEADS[i] && (
                <Perch className="max-[339px]:hidden" style={{ left: "50%", bottom: `min(${HEADS[i]}px, ${(100 * HEADS[i]) / HIGH}%)` }} />
              )}
            </Art>
            <span className="mt-3 block px-2 text-[13px] font-semibold leading-[1.38] [text-wrap:balance] max-[399px]:px-0 max-[359px]:text-[11.5px] sm:px-0 lg:mt-[26px] lg:text-[16px]">
              <span className="opens">{nameOf(app)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
