//
//  iamngoni.dev
//  Tree.tsx
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * All projects as one baobab. The oldest branches are there when the page opens, the others grow while it is scrolled.
 * Whoever points at a branch sees what it is, and a filter turns its branches blue.
 */
import { useEffect, useState } from "react";
import { chosenBy, grove, plan } from "~/lib/baobab";
import { kindOf, nameOf, type Filter } from "~/lib/projects";
import { useScroll } from "~/lib/scroll";
import { clamp } from "~/pencil/field";
import type { Place } from "~/pencil/stage";
import { branchAt, branchesOf, TREE } from "~/pencil/tree";
import { Art } from "../pencil/Drawing";
import { Pointing, type Pointed } from "../pencil/Pointing";

/** How much of it is there at first. The rest has grown when the page has been moved by this share of the window. */
const FIRST = 0.66;
const GROWS = 0.4;

const fit = ({ width }: { width: number }) => {
  const scale = width / TREE.width;
  return { scale, thin: Math.max(0.72, Math.sqrt(scale)) };
};

function useGrown(): number {
  const [grown, set] = useState(0);
  useScroll(() => {
    const now = Math.round(clamp(scrollY / (innerHeight * GROWS)) * grove.length) / grove.length;
    // What has grown stays
    set((old) => Math.max(old, now));
  });
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) set(1);
  }, []);
  return grown;
}

export function Tree({ filter, className = "" }: { filter: Filter; className?: string }) {
  const grown = useGrown();
  const [pointed, point] = useState<Pointed>();
  const chosen = pointed ? [pointed.index] : chosenBy(filter);
  const until = chosen.length ? 1 : FIRST + (1 - FIRST) * grown;
  const { counts } = plan;

  return (
    <div className={className} style={{ aspectRatio: `${TREE.width} / ${TREE.height}` }}>
      <Art
        className="absolute inset-0"
        label={`A baobab in pencil with ${grove.length} branches, one for every project. The ${plan.fruits.length} featured ones carry fruit.`}
        pieces={[
          { part: "baobab", options: (place: Place) => ({ ...plan, ...fit(place) }), seed: 51, until, lasts: 3 },
          chosen.length > 0 && {
            part: "branches",
            layer: "over",
            options: (place: Place) => ({ counts, chosen, ...fit(place) }),
            seed: 52,
            lasts: pointed ? 0.25 : 0.9,
          },
        ]}
      />
      <Pointing
        label="All projects, branch by branch"
        range={[0, grove.length - 1]}
        at={(x, y, { width }) => {
          const { scale } = fit({ width });
          return branchAt(counts, x / scale, y / scale, 26 / scale);
        }}
        placeOf={(index, { width }) => {
          const { scale } = fit({ width });
          const [x, y] = branchesOf(counts)[index].tip.map((v) => v * scale);
          return [x - 14, y - 14, x + 14, y + 14];
        }}
        tell={(index) => [nameOf(grove[index]), grove[index].say ?? kindOf(grove[index])]}
        way={(index) => (index === undefined ? undefined : `/code/${grove[index].id}`)}
        does="open it"
        pointed={pointed}
        onPoint={point}
      />
    </div>
  );
}
