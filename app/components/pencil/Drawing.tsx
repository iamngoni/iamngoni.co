//
//  iamngoni.dev
//  Drawing.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Ties the pencil to React. A `Drawing` is a part of the page with canvases under its words. What is
 * drawn there is attached to elements inside of it, so the layout stays ordinary HTML and CSS.
 */
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type ReactNode,
  type RefObject,
} from "react";
import { Drawing as Canvases, type Bleed, type Piece, type Sketch } from "~/pencil/stage";

const Around = createContext<Canvases | null>(null);

interface DrawingProps {
  as?: ElementType;
  id?: string;
  className?: string;
  style?: CSSProperties;
  /** How far strokes may run past this part of the page, in pixels. */
  bleed?: Bleed;
  children: ReactNode;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

export function Drawing({ as: Tag = "section", bleed, className = "", children, ...rest }: DrawingProps) {
  const root = useRef<HTMLElement>(null);
  const base = useRef<HTMLCanvasElement>(null);
  const over = useRef<HTMLCanvasElement>(null);
  const [canvases] = useState(() => new Canvases());
  const { top = 0, right = 0, bottom = 0, left = 0 } = bleed ?? {};

  useEffect(() => {
    if (!root.current || !base.current || !over.current) return;
    return canvases.attach(root.current, base.current, over.current, { top, right, bottom, left });
  }, [canvases, top, right, bottom, left]);

  return (
    <Around value={canvases}>
      <Tag ref={root} className={`drawing ${className}`} {...rest}>
        <canvas ref={base} aria-hidden="true" width={0} height={0} />
        <canvas ref={over} aria-hidden="true" width={0} height={0} />
        {children}
      </Tag>
    </Around>
  );
}

/** Draws one piece around an element of the drawing it stands in. Null takes it away. */
export function usePiece(at: RefObject<HTMLElement | null>, piece: Piece | null | false | undefined): void {
  const canvases = useContext(Around);
  const sketch = useRef<Sketch | null>(null);

  useEffect(() => {
    const element = at.current;
    if (!canvases || !element) return;
    if (!piece) {
      if (sketch.current) canvases.take(sketch.current);
      sketch.current = null;
    } else if (sketch.current) {
      canvases.change(sketch.current, piece);
    } else {
      sketch.current = canvases.put(element, piece);
    }
  });

  useEffect(
    () => () => {
      if (sketch.current) canvases?.take(sketch.current);
      sketch.current = null;
    },
    [canvases],
  );
}

function Attached({ to, piece }: { to: RefObject<HTMLElement | null>; piece: Piece }) {
  usePiece(to, piece);
  return null;
}

type Pieces = readonly (Piece | null | false | undefined)[];

/** Several pieces that belong to one element. The place of each in the list has to stay the same. */
export function Attach({ to, pieces }: { to: RefObject<HTMLElement | null>; pieces: Pieces }) {
  return pieces.map((piece, i) => piece && <Attached key={i} to={to} piece={piece} />);
}

interface ArtProps {
  pieces: Pieces;
  className?: string;
  style?: CSSProperties;
  /** What is to be seen, for people who cannot see it. Without it the picture is only decoration. */
  label?: string;
  /** Other pieces may stand on its lower edge and look for it. */
  ground?: boolean;
  children?: ReactNode;
}

/** An empty place on the page for a picture. */
export function Art({ pieces, label, ground, className, style, children }: ArtProps) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      className={className}
      style={style}
      data-ground={ground || undefined}
      {...(label ? { role: "img", "aria-label": label } : children ? {} : { "aria-hidden": true })}
    >
      <Attach to={ref} pieces={pieces} />
      {children}
    </div>
  );
}
