//
//  iamngoni.dev
//  Perch.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * A place where the bird can sit: exactly where its feet go. It takes no room and nobody sees it. The
 * bird prefers some kinds to others, see app/bird/way.ts. `faces` is for places with words on one side:
 * there it looks at the words, and its tail hangs down on the other side.
 */
import type { CSSProperties, Ref } from "react";
import type { Place } from "~/bird/way";

interface PerchProps {
  kind?: Place["kind"];
  faces?: "left" | "right";
  className?: string;
  style?: CSSProperties;
  ref?: Ref<HTMLElement>;
}

export const Perch = ({ kind = "", faces, className = "", style, ref }: PerchProps) => (
  <i ref={ref} aria-hidden="true" data-perch={kind} data-faces={faces} className={`pointer-events-none absolute ${className}`} style={style} />
);
