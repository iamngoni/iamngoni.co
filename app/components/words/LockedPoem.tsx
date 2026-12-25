//
//  iamngoni.dev
//  LockedPoem.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The poem that is not public: a doorway that is walled up, with one stone missing where the word goes.
 * The page only has the encrypted text. The word never leaves the browser, and the right one opens the
 * doorway there.
 */
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { typographic } from "~/lib/files";
import type { Poem } from "~/lib/poetry";
import { decryptProtectedContent, isWrongWord, type ProtectedContent } from "~/lib/protected-content";
import { versesOf } from "~/lib/reading";
import type { Piece, Place } from "~/pencil/stage";
import { Art, Drawing } from "../pencil/Drawing";
import { Title } from "../pencil/Title";
import { PoemHead, PoemTitle } from "./Poem";
import { Verses } from "./Verses";

type Verses_ = readonly (readonly string[])[];

const WRONG = "That word did not open this piece.";
const BROKEN = "This piece cannot be opened right now.";

/** The doorway on a wide screen and on a phone. Its element is as wide and as high as the wall. */
const BIG = { width: 480, height: 560, gap: [190, 340] as const, course: 18 };
const SMALL = { width: 400, height: 470, gap: [170, 300] as const, course: 17 };

const doorway = ({ width, height, room }: Place) => {
  const door = room < 900 ? SMALL : BIG;
  return { ...door, x: 0, ground: height, scale: width / door.width };
};

function Door({ open, className }: { open: boolean; className: string }) {
  const pieces: (Piece | false)[] = [
    { part: "doorway", options: doorway, seed: 201, lasts: 1.5 },
    !open && { part: "closed", options: doorway, seed: 202, from: 0.5, lasts: 1.2 },
    open && { part: "through", options: doorway, seed: 203, lasts: 1.6 },
  ];
  return (
    <Drawing as="div" className={className} bleed={{ top: 40, left: 64, right: 80 }}>
      <Art
        className="mx-auto w-[calc(336*var(--p))] [aspect-ratio:400/470] lg:mx-0 lg:w-[calc(480*var(--u))] lg:[aspect-ratio:480/560]"
        label={
          open
            ? "A pencil drawing of an open doorway in a dry stone wall, with a narrow passage behind it."
            : "A pencil drawing of a doorway that is walled up. One stone is missing."
        }
        pieces={pieces}
      />
    </Drawing>
  );
}

export function LockedPoem({ poem: { title, date }, locked }: { poem: Poem; locked: ProtectedContent }) {
  const [verses, open] = useState<Verses_ | null>(null);
  const head = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!verses) return;
    scrollTo(0, 0);
    head.current?.focus({ preventScroll: true });
  }, [verses]);

  return (
    <article className="px-edge lg:grid lg:grid-cols-[minmax(0,1fr)_calc(504*var(--u))] lg:gap-x-10">
      <div>
        <PoemHead>
          {verses ? (
            <div ref={head} tabIndex={-1} className="outline-none">
              <PoemTitle key="open" title={title} date={date} lines={verses.flat().length} />
            </div>
          ) : (
            <Title
              key="locked"
              as="h1"
              big={76}
              small={52}
              lasts={0.7}
              className="mt-[calc(16*var(--p))] !leading-[1.08] lg:mt-[calc(26*var(--u))] lg:!leading-[1.055]"
            >
              {[{ text: "This piece" }, { text: "is not public.", from: 0.4 }]}
            </Title>
          )}
        </PoemHead>
        {verses ? <Verses verses={verses} className="mt-7 lg:mt-10" /> : <Word locked={locked} onOpen={open} />}
      </div>
      <Door
        open={verses !== null}
        className="mt-[72px] lg:sticky lg:top-[min(calc(270*var(--u)),calc(100svh-600*var(--u)))] lg:mt-[calc(270*var(--u))] lg:self-start"
      />
    </article>
  );
}

function Word({ locked, onOpen }: { locked: ProtectedContent; onOpen: (verses: Verses_) => void }) {
  const [word, setWord] = useState("");
  const [shown, show] = useState(false);
  const [opening, setOpening] = useState(false);
  const [problem, setProblem] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const id = useId();

  const tryIt = async (event: FormEvent) => {
    event.preventDefault();
    if (opening || !word) return;
    setOpening(true);
    setProblem("");
    try {
      const text = await decryptProtectedContent(locked, word);
      onOpen(versesOf(text).map((verse) => verse.map((line) => typographic(line))));
    } catch (error) {
      setProblem(isWrongWord(error) ? WRONG : BROKEN);
      setOpening(false);
      input.current?.focus();
    }
  };

  return (
    <form onSubmit={tryIt} className="mt-5 lg:mt-7">
      <p className="max-w-[350px] text-[17.5px] lg:max-w-none lg:text-[19px]">
        If it was meant for you, you already know the word.
      </p>
      <label htmlFor={id} className="mt-[26px] block text-[16.5px] font-semibold lg:mt-[38px] lg:text-[17px]">
        Word
      </label>
      <div className="mt-1.5 flex items-center gap-3 lg:gap-4">
        <div className="field min-w-0 flex-1 text-[17px] lg:max-w-[300px] lg:text-[18px]" data-wrong={problem === WRONG || undefined}>
          <input
            ref={input}
            id={id}
            type={shown ? "text" : "password"}
            value={word}
            onChange={(event) => {
              setWord(event.target.value);
              setProblem("");
            }}
            readOnly={opening}
            required
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Enter it here"
            aria-invalid={problem === WRONG || undefined}
            aria-describedby={problem ? `${id}-problem` : undefined}
            className={word ? "pr-[76px]" : ""}
          />
          {word && (
            <button
              type="button"
              className="link reach ring-focus !absolute right-[18px] top-1/2 -translate-y-[calc(50%-3px)] text-[16px]"
              onClick={() => show(!shown)}
            >
              {shown ? "Hide" : "Show"}
              <span className="sr-only"> the word</span>
            </button>
          )}
        </div>
        <button type="submit" className="button ring-focus lg:w-[130px]" aria-disabled={opening || undefined}>
          {opening ? "Opening..." : "Open"}
        </button>
      </div>
      <p id={`${id}-problem`} role="alert" className="mt-4 text-[16.5px] font-semibold lg:mt-5 lg:text-[17px]">
        {problem}
      </p>
    </form>
  );
}
