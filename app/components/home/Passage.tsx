//
//  iamngoni.dev
//  Passage.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The narrow passage between the posts and the poems. Whoever scrolls walks into it. */
import { useEffect, useRef, useState } from "react";
import type { Place } from "~/pencil/stage";
import type { Walk } from "~/pencil/walk";
import { Art } from "../pencil/Drawing";
import { Perch } from "../pencil/Perch";

const fit = ({ width }: Place) => {
  const scale = width / 400;
  return { scale, thin: scale < 0.95 ? 0.94 : 1, x: 0, y: 0 };
};

export function Passage({ className }: { className: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  /** Where nothing may move, or cannot, it is a still drawing. */
  const [still, setStill] = useState(false);

  useEffect(() => {
    const on = canvas.current;
    if (!on) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      return;
    }
    let walk: Walk | undefined;
    let gone = false;
    const fails = () => setStill(true);
    void import("~/pencil/walk").then(({ Walk }) => {
      if (!gone) walk = new Walk(on.parentElement!, on, fails);
    }, fails);
    return () => {
      gone = true;
      walk?.stop();
    };
  }, []);

  return (
    <Art
      className={`relative ${className}`}
      label="A pencil drawing of the narrow passage between two high walls at Great Zimbabwe."
      pieces={[still && { part: "passage", options: fit, lasts: 2.4 }]}
    >
      {!still && (
        <canvas
          ref={canvas}
          aria-hidden="true"
          width={0}
          height={0}
          className="wash pointer-events-none absolute inset-0 h-full w-full"
        />
      )}
      <Perch className="left-[10%] top-[5%]" />
      <Perch className="left-[52%] top-[96%]" />
    </Art>
  );
}
