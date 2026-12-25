//
//  iamngoni.dev
//  Laptop.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** A project as it looks on a laptop. The picture has its colours, the laptop is drawn around it. */
import type { Place } from "~/pencil/stage";
import { Art } from "../pencil/Drawing";

const onScreen = ({ width, height }: Place) => ({ screen: [0, 0, width, height] as const });

export function Laptop({ picture, title, className = "" }: { picture: string; title: string; className?: string }) {
  return (
    <Art
      className={`mx-auto aspect-[8/5] w-[calc(298*var(--p))] lg:mb-[calc(48*var(--u))] lg:w-full ${className}`}
      pieces={[{ part: "laptop", options: onScreen, seed: 111, from: 0.3, lasts: 1.7 }]}
    >
      <img
        src={picture}
        alt={`${title} on a laptop`}
        width={1184}
        height={740}
        fetchPriority="high"
        className="h-full w-full rounded-[2px]"
      />
    </Art>
  );
}
