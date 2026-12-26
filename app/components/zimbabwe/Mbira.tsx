//
//  iamngoni.dev
//  Mbira.tsx
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * What the jobs were done with, as the keys of a mbira. A key that is pointed at turns blue and says what it is, and one
 * that is pressed sounds. A thumb can slide over them, two thumbs can play at once, and the names below play them as well.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { keyAt, keyOn, NARROW, pitchOf, SCALE, WIDE, type Board } from "~/lib/mbira";
import { skillsOf, usedIn, type Skill } from "~/lib/skills";
import { slipAt } from "~/lib/slip";
import { useWidth } from "~/lib/through";
import { Voice } from "~/lib/voice";
import type { Box } from "~/pencil/shape";
import type { Place } from "~/pencil/stage";
import big from "~/pencil/zimbabwe/mbira.json?url";
import small from "~/pencil/zimbabwe/mbira-small.json?url";
import { Cutout } from "../pencil/Cutout";
import { Art, Drawing } from "../pencil/Drawing";

/** How far down the window the drawing begins and is finished. The keys come one after the other, between the wood and the bar. */
const SCROLL = [0.92, 0.3] as const;
const KEYS = [0.3, 0.86] as const;
/** What a mouse and a finger may miss a key by, in pixels. */
const MOUSE = 5;
const FINGER = 18;
/** A finger that moves further than this does not press. Sideways it slides over the keys, up and down it scrolls. */
const STAYS = 9;
/** A key swings so long and so far, in degrees, and its rings can be seen for a while. */
const SWINGS = { duration: 520, easing: "linear" } as const;
const SWING = [0, 0.62, -0.5, 0.4, -0.32, 0.24, -0.17, 0.11, -0.06, 0];
const RINGS = 1100;
/** So many keys can ring at the same time. */
const THUMBS = [0, 1, 2];

interface Pointed {
  /** The place of the skill, and so of its key: 0 is the deepest one. */
  index: number;
  by: "mouse" | "touch" | "keys";
}

interface Struck {
  index: number;
  /** How many keys were struck until then. */
  count: number;
}

const NAMES = new Map(SCALE.map((id, i) => [id, i]));
const boardFor = (near: boolean): Board => (near ? NARROW : WIDE);
const fileFor = (near: boolean) => (near ? small : big);
const isNear = ({ width, height }: { width: number; height: number }) => height > 1.2 * width;

/** One sheet of the drawing at its place. */
const fit = (sheet: string, on?: string) => (place: Place) => {
  const near = isNear(place);
  const scale = place.width / boardFor(near).size[0];
  const [x, y] = on ? keyOn(boardFor(near), on).on : [0, 0];
  return { file: fileFor(near), sheet, scale, x: x * scale, y: y * scale };
};
const partOf = (share: number) => SCROLL[0] + (SCROLL[1] - SCROLL[0]) * share;
const pieces = [
  { part: "drawn", options: fit("body"), seed: 1, lasts: 2, scroll: SCROLL } as const,
  ...WIDE.keys.map(({ id }, i, { length }) => {
    const at = (n: number) => partOf(KEYS[0] + ((KEYS[1] - KEYS[0]) * n) / length);
    return { part: "drawn", options: fit(id, id), seed: 1, lasts: 0.1, wait: 0.6 + 0.05 * i, scroll: [at(i), at(i + 1.6)] } as const;
  }),
];

interface MbiraProps {
  today: string;
  /** Tells which jobs belong to the key that is meant. */
  onMean: (jobs?: readonly number[]) => void;
  className?: string;
}

export function Mbira({ today, onMean, className = "" }: MbiraProps) {
  const skills = useMemo(() => skillsOf(today), [today]);
  const scene = useRef<HTMLDivElement>(null);
  const slip = useRef<HTMLDivElement>(null);
  const irons = useRef<(HTMLElement | null)[]>([]);
  const names = useRef<(HTMLButtonElement | null)[]>([]);
  const fingers = useRef(new Map<number, { x: number; y: number; along: boolean; last?: number }>());
  const [voice] = useState(() => new Voice());
  /** The blue keys are cut out as soon as somebody comes near. */
  const [ready, prepare] = useState(false);
  const [pointed, point] = useState<Pointed>();
  /** Where the arrow keys were last. */
  const [kept, keep] = useState(0);
  const [struck, strike] = useState<readonly Struck[]>([]);
  const count = useRef(0);
  const width = useWidth(scene);
  const near = width > 0 && !matchMedia("(min-width: 600px)").matches;
  const board = boardFor(near);
  const scale = width / board.size[0];
  const place = (index: number) => keyOn(board, SCALE[index]);

  useEffect(() => () => voice.close(), [voice]);

  const meant = pointed?.index;
  useEffect(() => {
    onMean(meant === undefined ? undefined : skills[meant].jobs);
  }, [meant, skills, onMean]);

  const play = (index: number, by: Pointed["by"]) => {
    prepare(true);
    voice.play(pitchOf(SCALE[index]));
    point({ index, by });
    const now = { index, count: ++count.current };
    strike((old) => [...old.slice(1 - THUMBS.length), now]);
    setTimeout(() => strike((old) => old.filter((it) => it !== now)), RINGS);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    irons.current[index]?.animate({ transform: SWING.map((turn) => `rotate(${turn}deg)`) }, SWINGS);
  };

  /** The key below the pointer. */
  const under = ({ clientX, clientY, pointerType }: PointerEvent) => {
    const { left, top } = scene.current!.getBoundingClientRect();
    const id = keyAt(board, (clientX - left) / scale, (clientY - top) / scale, (pointerType === "mouse" ? MOUSE : FINGER) / scale);
    return id === undefined ? undefined : NAMES.get(id);
  };

  const down = (event: PointerEvent) => {
    prepare(true);
    const index = under(event);
    if (event.pointerType !== "mouse") {
      fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY, along: false });
    } else if (event.button === 0 && index !== undefined) {
      play(index, "mouse");
    }
  };
  const move = (event: PointerEvent) => {
    const index = under(event);
    if (event.pointerType === "mouse") {
      if (index === meant && pointed?.by === "mouse") return;
      if (index === undefined) point(undefined);
      // With its button held, a mouse plays whatever it comes to
      else if (event.buttons & 1) play(index, "mouse");
      else point({ index, by: "mouse" });
      return;
    }
    const finger = fingers.current.get(event.pointerId);
    if (!finger) return;
    finger.along ||= Math.abs(event.clientX - finger.x) > STAYS;
    if (!finger.along || index === undefined || index === finger.last) return;
    finger.last = index;
    play(index, "touch");
  };
  /** A finger plays when it leaves, because only then it is certain that it did not want to scroll. */
  const up = (event: PointerEvent) => {
    const finger = fingers.current.get(event.pointerId);
    fingers.current.delete(event.pointerId);
    if (!finger || finger.along || Math.abs(event.clientY - finger.y) > STAYS) return;
    const index = under(event);
    if (index === undefined) point(undefined);
    else play(index, "touch");
  };

  // Escape puts the slip away, and so does a finger anywhere else
  const by = pointed?.by;
  useEffect(() => {
    if (!by) return;
    const away = (event: Event) => {
      const outside = !(event.target as Element).closest?.("[data-mbira]");
      if (event instanceof globalThis.KeyboardEvent ? event.key === "Escape" : by === "touch" && outside) point(undefined);
    };
    document.addEventListener("keydown", away);
    document.addEventListener("pointerdown", away);
    return () => {
      document.removeEventListener("keydown", away);
      document.removeEventListener("pointerdown", away);
    };
  }, [by]);

  useLayoutEffect(() => {
    if (meant === undefined || !slip.current || !scene.current || !scale) return;
    const { left, top } = scene.current.getBoundingClientRect();
    const { tip, begin } = place(meant);
    const [x, y] = [tip[0] * scale, tip[1] * scale];
    const spot: Box = by === "touch" ? [x - 14, begin[1] * scale, x + 14, y + 14] : [x - 14, y - 40, x + 14, y + 14];
    const page: Box = [12 - left, 8 - top, document.documentElement.clientWidth - 12 - left, innerHeight - 8 - top];
    const { offsetWidth, offsetHeight, style } = slip.current;
    const size = [offsetWidth, offsetHeight] as const;
    // Whoever plays with the names may not see the key any more. Then it lies at the name.
    const name = names.current[meant]!.getBoundingClientRect();
    const [a, b] =
      y > page[1] && y < page[3]
        ? slipAt(spot, size, page, document.documentElement.clientWidth >= 900)
        : slipAt([name.left - left, name.top - top, name.right - left, name.bottom - top], size, page);
    style.transform = `translate(${Math.round(a)}px, ${Math.round(b)}px)`;
  });

  /** Along the names with the arrow keys. */
  const walk = (event: KeyboardEvent) => {
    const steps: Record<string, number> = { ArrowRight: kept + 1, ArrowDown: kept + 1, ArrowLeft: kept - 1, ArrowUp: kept - 1, Home: 0, End: skills.length - 1 };
    const to = steps[event.key];
    if (to === undefined) return;
    event.preventDefault();
    names.current[Math.min(skills.length - 1, Math.max(0, to))]?.focus();
  };

  return (
    <Drawing as="div" className={className} bleed={{ top: 12, right: 44, bottom: 12, left: 44 }}>
      <div data-mbira ref={scene} className="relative -mx-edge aspect-[600/860] print:hidden sm:mx-auto sm:aspect-square sm:w-full sm:max-w-[680px] xl:-mx-6 xl:w-auto xl:max-w-none">
        <Art
          className="absolute inset-0"
          label={`A mbira in its gourd, drawn in pencil. It has ${skills.length} iron keys, one for each thing the jobs were done with.`}
          pieces={[
            ...pieces,
            // Each keeps its place in the list for as long as it rings
            ...THUMBS.map((thumb) => {
              const it = struck.find((one) => one.count % THUMBS.length === thumb);
              return (
                it &&
                ({
                  part: "drawn",
                  layer: "over",
                  seed: it.count,
                  lasts: 0.4,
                  options: (at: Place) => {
                    const { tip } = place(it.index);
                    const sound = fit("sound")(at);
                    return { ...sound, x: tip[0] * sound.scale, y: tip[1] * sound.scale };
                  },
                } as const)
              );
            }),
          ]}
        />
        {ready &&
          scale > 0 &&
          SCALE.map((id, i) => {
            const [x, y] = place(i).on;
            const on = i === meant || struck.some(({ index }) => index === i);
            return (
              <Cutout
                key={id}
                ref={(it) => void (irons.current[i] = it)}
                file={fileFor(near)}
                sheet={id}
                scale={scale}
                blue
                className={`pointer-events-none ${on ? "" : "invisible"}`}
                style={{ left: x * scale, top: y * scale }}
              />
            );
          })}
        <div
          aria-hidden="true"
          className="pointing select-none"
          style={{ cursor: by === "mouse" ? "pointer" : undefined }}
          onPointerEnter={() => prepare(true)}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={({ pointerId }) => fingers.current.delete(pointerId)}
          onPointerLeave={({ pointerType }) => pointerType === "mouse" && by === "mouse" && point(undefined)}
        />
        {pointed && <Told ref={slip} skill={skills[pointed.index]} keys={by === "keys"} />}
      </div>
      <p className="mt-1.5 text-[15px] leading-[1.45] text-soft print:hidden sm:text-center">A mbira dzavadzimu in its gourd, tuned to nyamaropa.</p>
      <ul
        data-mbira
        role="toolbar"
        aria-label="The keys, from the deepest to the highest"
        className="mt-5 flex flex-wrap gap-x-4 gap-y-1 lg:gap-y-0 [@media(pointer:coarse)]:gap-y-0"
        onKeyDown={walk}
      >
        {skills.map(({ name }, i) => (
          <li key={name} role="none">
            <button
              ref={(it) => void (names.current[i] = it)}
              type="button"
              tabIndex={i === kept ? 0 : -1}
              aria-label={`${name}: ${usedIn(skills[i])}`}
              className={`reach ring-focus relative py-1 [--reach:0_-8px] [@media(pointer:coarse)]:min-h-[44px] ${i === meant ? "text-deep" : ""}`}
              onPointerEnter={({ pointerType }) => pointerType === "mouse" && (prepare(true), point({ index: i, by: "mouse" }))}
              onPointerLeave={({ pointerType }) => pointerType === "mouse" && by === "mouse" && point(undefined)}
              onFocus={({ currentTarget }) => {
                keep(i);
                prepare(true);
                if (currentTarget.matches(":focus-visible")) point({ index: i, by: "keys" });
              }}
              onBlur={() => by === "keys" && point(undefined)}
              onClick={(event) => play(i, by ?? (event.detail ? "touch" : "keys"))}
            >
              {name}
            </button>
          </li>
        ))}
      </ul>
    </Drawing>
  );
}

/** The slip of paper beside a key. */
function Told({ skill, keys, ref }: { skill: Skill; keys: boolean; ref: React.Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} aria-hidden="true" className="slip left-0 top-0">
      <strong className="block text-[17px] leading-[1.35]">{skill.name}</strong>
      <span className="block">{usedIn(skill)}</span>
      {keys && <span className="block text-soft">Enter plays it, the arrow keys go on</span>}
    </div>
  );
}
