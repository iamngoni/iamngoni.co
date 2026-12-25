//
//  iamngoni.dev
//  Window.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** A terminal, or a few lines of code, in a window that the pencil draws. */
import type { Place } from "~/pencil/stage";
import { Art } from "../pencil/Drawing";

const frame = ({ width, height }: Place) => ({ frame: [1, 1, width - 1, height - 1] as const });
const guides = ({ width, height, room }: Place) =>
  room < 900
    ? null
    : {
        lines: [0, height].map((y) => [-64, y, width + 60, y]),
      };

/** Comments are quieter than what does something. */
function Line({ text }: { text: string }) {
  const at = /^\s*(#|\/\/)/.test(text) ? 0 : text.search(/(?<=\s)\/\/ /);
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <span className="text-soft">{text.slice(at)}</span>
    </>
  );
}

interface WindowProps {
  title: string;
  lines: readonly string[];
  /** A terminal waits for the next command. */
  waits?: boolean;
  className?: string;
}

export function Window({ title, lines, waits = false, className = "" }: WindowProps) {
  return (
    <Art
      className={`relative -mx-2 lg:mr-0 lg:-ml-3 ${className}`}
      pieces={[
        { part: "leads", options: guides, seed: 115, from: 0.2, lasts: 0.4 },
        { part: "window", options: frame, seed: 116, from: 0.3, lasts: 1.2 },
      ]}
    >
      <p className="absolute inset-x-0 top-0 text-center text-[15px] leading-[37px] text-soft">{title}</p>
      <pre className="whitespace-pre-wrap px-[22px] pb-[14px] pt-[52px] font-mono text-[13.5px] leading-[1.63] [overflow-wrap:anywhere] lg:text-[14.5px]">
        {lines.map((line, i) => (
          <span key={i} className="block pl-[2ch] -indent-[2ch]">
            <Line text={line || " "} />
          </span>
        ))}
        {waits && (
          <span className="block" aria-hidden="true">
            $ <span className="cursor" />
          </span>
        )}
      </pre>
    </Art>
  );
}
