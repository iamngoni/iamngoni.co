//
//  iamngoni.dev
//  Title.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * A heading that the pencil writes. The words stay in the page for reading, searching and copying;
 * they turn clear when the drawn letters are finished. Letters the pencil does not know stay in ink.
 */
import { useRef, type CSSProperties, type ElementType } from "react";
import type { LetterStyle } from "~/pencil/makers/letters";
import { ASCENT, lettersIn, sizeOf } from "~/pencil/type";
import { usePiece } from "./Drawing";
import { Perch } from "./Perch";

interface LineProps {
  text: string;
  look?: LetterStyle;
  /** Seconds before the pencil begins, and how long it writes. */
  from?: number;
  lasts?: number;
  /** The bird may sit on one of its letters: which one, counted from the end, and how high that is, in letter sizes. */
  perch?: readonly [letter: number, up: number];
}

function Line({ text, look = "plain", from = 0, lasts = 0.9, perch, whole }: LineProps & { whole: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  usePiece(ref, {
    part: "letters",
    from,
    lasts,
    options: (place) => {
      const rows = lettersIn(place);
      const narrow = place.room < 900;
      return rows.length
        ? { size: sizeOf(place.element), rows, look, past: narrow ? [12, 16] : [20, 26] }
        : null;
    },
    onDone: () => ref.current?.setAttribute("data-drawn", ""),
    onFail: () => ref.current?.setAttribute("data-plain", ""),
  });
  return (
    <span ref={ref} className={`drawn block ${whole ? "whitespace-nowrap" : ""}`}>
      {perch ? <Perched text={text} letter={text.length - perch[0]} up={perch[1]} /> : text}
    </span>
  );
}

const Perched = ({ text, letter, up }: { text: string; letter: number; up: number }) => (
  <>
    {text.slice(0, letter - 1)}
    <span className="relative">
      {text.slice(letter - 1, letter)}
      <Perch faces="left" className="left-[60%]" style={{ top: `${ASCENT - up}em` }} />
    </span>
    {text.slice(letter)}
  </>
);

interface TitleProps {
  as?: ElementType;
  id?: string;
  className?: string;
  /** The size of the letters on a wide screen and on a phone, in units of the design. */
  big: number;
  small: number;
  look?: LetterStyle;
  from?: number;
  lasts?: number;
  perch?: LineProps["perch"];
  /** Either one text that breaks where it has to, or whole lines, each with its own look. */
  children: string | readonly LineProps[];
}

export function Title({ as: Tag = "h2", id, className = "", big, small, children, ...line }: TitleProps) {
  const lines = typeof children === "string" ? [{ text: children }] : children;
  return (
    <Tag id={id} className={`title ${className}`} style={{ "--big": big, "--small": small } as CSSProperties}>
      {lines.map((own) => (
        <Line key={own.text} {...line} {...own} whole={typeof children !== "string"} />
      ))}
    </Tag>
  );
}
