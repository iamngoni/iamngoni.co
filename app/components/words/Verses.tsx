//
//  iamngoni.dev
//  Verses.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** A poem, line for line. The rest of a line that is too long goes on further in, as in printed poems. */
import { memo, type Ref } from "react";

interface VersesProps {
  verses: readonly (readonly string[])[];
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** The wall beside it changes with every line that is read. The poem itself does not. */
export const Verses = memo(function Verses({ verses, className = "", ref }: VersesProps) {
  return (
    <div
      ref={ref}
      className={`max-w-[620px] space-y-[21px] text-[18.5px] leading-[1.6] lg:space-y-[23px] lg:text-[20px] ${className}`}
    >
      {verses.map((verse, i) => (
        <p key={i}>
          {verse.map((line, j) => (
            <span key={j} className="verse-line">
              {line}
            </span>
          ))}
        </p>
      ))}
    </div>
  );
});
