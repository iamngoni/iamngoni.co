//
//  iamngoni.dev
//  Portrait.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The portrait beside the introduction, drawn after the photo that was on the site before. */
import { siteName } from "~/lib/site";
import file from "~/pencil/portrait.json?url";
import type { Place } from "~/pencil/stage";
import { Art } from "../pencil/Drawing";

/** Where the middle of the face is in the photo, from left to right. */
const MIDDLE = 601;

const fit = ({ width, room }: Place) => {
  if (room >= 900) {
    const unit = width / 800;
    return { file, scale: 0.66 * unit, x: 0, y: -120 * unit };
  }
  const unit = Math.min(width, 560) / 402;
  return { file, scale: 0.46 * unit, x: width / 2 - MIDDLE * 0.46 * unit, y: -72 * unit };
};

export function Portrait() {
  return (
    <Art
      className="-mx-edge h-[calc(497*var(--p))] lg:absolute lg:left-[calc(50%-710*var(--u))] lg:top-[calc(28*var(--u))] lg:mx-0 lg:h-[calc(780*var(--u))] lg:w-[calc(800*var(--u))]"
      label={`A pencil portrait of ${siteName}, with short hair, glasses and a light polo shirt.`}
      pieces={[{ part: "portrait", options: fit, seed: 61, lasts: 3.4 }]}
    />
  );
}
