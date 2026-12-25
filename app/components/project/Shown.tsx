//
//  iamngoni.dev
//  Shown.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * A product on a laptop or a phone. First the pencil draws what is on the screen, as fast as the page is
 * scrolled, and when the drawing is finished it gets its colours.
 */
import { useRef, type ReactNode } from "react";
import { productOf } from "~/lib/pictures";
import type { Place } from "~/pencil/stage";
import { Art } from "../pencil/Drawing";

interface ShownProps {
  /** The name of its picture. */
  name: string;
  phone: boolean;
  /** What is to be seen, for people who cannot see it. */
  label: string;
  seed: number;
  className: string;
  children?: ReactNode;
}

/** How round the corners of a laptop's picture are, in pixels. */
const CORNER = 3;
const onScreen = ({ width, height }: Place) => ({ screen: [0, 0, width, height] as const });

export function Shown({ name, phone, label, seed, className, children }: ShownProps) {
  const image = useRef<HTMLImageElement>(null);
  const { colour, sketch } = productOf(name, phone);
  return (
    <Art
      className={`${phone ? "aspect-[270/584]" : "aspect-[8/5]"} ${className}`}
      pieces={[
        {
          part: phone ? "handset" : "laptop",
          options: (place) => ({ ...onScreen(place), ...(phone && { bare: true }) }),
          seed,
          lasts: 0.9,
          scroll: [1, 0.74],
        },
        {
          part: "app",
          options: (place) => ({ ...onScreen(place), file: sketch, ...(!phone && { corner: CORNER }) }),
          seed: seed + 1,
          lasts: 1.3,
          scroll: [0.98, 0.62],
          onDone: () => image.current?.setAttribute("data-on", ""),
          onFail: () => image.current?.setAttribute("data-on", ""),
        },
      ]}
    >
      <img
        ref={image}
        src={colour}
        alt={label}
        width={phone ? 540 : 1184}
        height={phone ? 1168 : 740}
        loading="lazy"
        className="wash h-full w-full"
        style={{ borderRadius: phone ? "10.74% / 4.97%" : CORNER }}
      />
      {children}
    </Art>
  );
}
