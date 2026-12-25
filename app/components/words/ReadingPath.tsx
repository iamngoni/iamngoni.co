//
//  iamngoni.dev
//  ReadingPath.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The same as the tower, for a phone: a narrow wall along the top of the screen, laid from left to right. */
import type { Length } from "~/lib/reading";
import type { Place } from "~/pencil/stage";
import { Art, Drawing } from "../pencil/Drawing";
import type { Reading } from "./useReading";

export function ReadingPath({ post: { courses, parts }, reading: { laid } }: { post: Length; reading: Reading }) {
  const read = laid / courses;
  const way = ({ width, height }: Place) => ({
    x: 0,
    width,
    ground: height - 9,
    marks: parts.map(({ course }) => course / courses),
  });
  return (
    <Drawing as="div" className="sticky top-0 z-20 bg-paper px-edge lg:hidden">
      <Art
        className="h-14"
        pieces={[
          { part: "path", options: way, until: Math.max(read, 0.01), seed: 3, lasts: 4 },
          read < 1 && {
            part: "pathRest",
            layer: "over",
            still: true,
            options: (place) => ({ ...way(place), read }),
            seed: 4,
            lasts: 0.8,
          },
        ]}
      />
    </Drawing>
  );
}
