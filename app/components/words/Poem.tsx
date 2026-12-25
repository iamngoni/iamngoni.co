//
//  iamngoni.dev
//  Poem.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** A poem that everybody can read, with its wall, and the way to the one before it. */
import { Link } from "@tanstack/react-router";
import { useMemo, useRef, type ReactNode } from "react";
import { longDate } from "~/lib/dates";
import type { Poem as Written, PoemCard } from "~/lib/poetry";
import { OVER_POEM, titleSize } from "~/lib/titles";
import { Drawing } from "../pencil/Drawing";
import { Title } from "../pencil/Title";
import { FinishedWall, GrowingWall } from "./PoemWall";
import { Verses } from "./Verses";

/** The way back to all poems, and what stands under it. */
export function PoemHead({ children }: { children: ReactNode }) {
  return (
    <Drawing
      as="header"
      className="pt-[92px] lg:pt-[max(104px,calc(116*var(--u)))]"
      bleed={{ left: 40, right: 60 }}
    >
      <Link to="/thoughts" activeOptions={{ exact: true }} className="link reach ring-focus text-[17px]">
        All verses
      </Link>
      {children}
    </Drawing>
  );
}

/** Its name, its day and how long it is. */
export function PoemTitle({ title, date, lines }: { title: string; date: string; lines: number }) {
  return (
    <>
      <Title
        as="h1"
        {...titleSize(title, OVER_POEM)}
        className="mt-[calc(10*var(--p))] lg:mt-0 lg:w-[calc(716*var(--u))] lg:!leading-[1.12]"
      >
        {title}
      </Title>
      <p className="mt-2 text-[16px] text-soft lg:mt-3 lg:text-[17px]">
        {longDate(date)}, {lines} lines
      </p>
    </>
  );
}

export function Poem({ poem: { title, date, verses } }: { poem: Written }) {
  const text = useRef<HTMLDivElement>(null);
  const lengths = useMemo(() => verses.flat().map((line) => line.length), [verses]);
  return (
    <article className="px-edge lg:grid lg:grid-cols-[minmax(0,1fr)_calc(444*var(--u))] lg:gap-x-[calc(64*var(--u))]">
      <div>
        <PoemHead>
          <PoemTitle title={title} date={date} lines={lengths.length} />
        </PoemHead>
        <Verses ref={text} verses={verses} className="mt-7 lg:mt-[calc(42*var(--u))]" />
        <FinishedWall lengths={lengths} />
      </div>
      <GrowingWall lengths={lengths} poem={text} />
    </article>
  );
}

export function PoemBefore({ poem: { slug, title, opening } }: { poem: PoemCard }) {
  return (
    <section aria-label="Before this one" className="mt-[58px] px-edge lg:mt-20">
      <p className="text-[16px] text-soft">Before this one</p>
      <p className="lg:flex lg:items-baseline lg:gap-6">
        <Link
          to="/thoughts/$slug"
          params={{ slug }}
          className="link ring-focus text-[26px] !font-bold leading-[1.25] lg:text-[28px]"
        >
          {title}
        </Link>
        <span className="mt-2 block text-[16.5px] text-soft lg:mt-0 lg:text-[17px]">{opening[0]}</span>
      </p>
    </section>
  );
}
