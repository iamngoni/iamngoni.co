//
//  iamngoni.dev
//  Cutout.tsx
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * A drawing that is cut out of its paper, so that it can be moved over others: a boulder, a coach, a petal. It is
 * an element without a size at the point the drawing turns around, and whoever holds it moves it with `transform`.
 */
import { useEffect, useRef, type CSSProperties, type ReactNode, type Ref } from "react";
import { near } from "~/pencil/model";
import { theStage } from "~/pencil/stage";

interface CutoutProps {
  /** The address of the file, and the sheet in it. */
  file: string;
  sheet: string;
  /** How big it gets on the page, and how thick its lines. It is drawn as soon as this is more than 0. */
  scale: number;
  thin?: number;
  /** All of it in the other pencil. */
  blue?: boolean;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<HTMLDivElement>;
  children?: ReactNode;
}

export function Cutout({ file, sheet, scale, thin, blue, className = "", style, ref, children }: CutoutProps) {
  const paper = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const at = paper.current;
    if (!at || scale <= 0) return;
    const ends = new AbortController();
    void (async () => {
      // The part of the page it stands in, because it may itself still be outside of the window
      await near(at.closest<HTMLElement>(".drawing") ?? at, ends.signal);
      const options = { file, sheet, scale, thin, blue, x: 0, y: 0 };
      const picture = await theStage().picture({ part: "drawn", width: 0, height: 0, seed: 1, options }, true).catch(() => null);
      if (!picture || ends.signal.aborted) return;
      const { canvas, x, y, width, height } = picture;
      canvas.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${width}px;height:${height}px;max-width:none`;
      at.replaceChildren(canvas);
    })();
    return () => ends.abort();
  }, [file, sheet, scale, thin, blue]);

  return (
    <div ref={ref} className={`absolute h-0 w-0 ${className}`} style={style}>
      <span ref={paper} aria-hidden="true" />
      {children}
    </div>
  );
}
