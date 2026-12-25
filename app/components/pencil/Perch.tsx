//
//  iamngoni.dev
//  Perch.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * A place where the bird can sit: exactly where its feet go. It takes no room and nobody sees it. The
 * bird prefers some kinds to others, see app/bird/way.ts.
 */
import type { CSSProperties } from "react";
import type { Place } from "~/bird/way";

export const Perch = ({ kind = "", className = "", style }: { kind?: Place["kind"]; className?: string; style?: CSSProperties }) => (
  <i aria-hidden="true" data-perch={kind} className={`pointer-events-none absolute ${className}`} style={style} />
);
