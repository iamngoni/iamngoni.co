//
//  iamngoni.dev
//  Lily.tsx
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * A flame lily, the national flower, that climbs up from the edge of the page. When its stem is drawn, a bud hangs from
 * it and opens. Afterwards it nods when somebody touches it or goes to the email address beside it.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { bloomAt, OPEN, petals, stamens, type Held } from "~/lib/lily";
import { useWidth } from "~/lib/through";
import { theStage, type Place } from "~/pencil/stage";
import plant from "~/pencil/zimbabwe/lily-places.json";
import file from "~/pencil/zimbabwe/lily.json?url";
import { Cutout } from "../pencil/Cutout";
import { Art } from "../pencil/Drawing";

/** From this width on there is room for a leaf beside the words. */
const ROOMY = 1200;
/** The flower waits so many seconds for its petals to be drawn. */
const PATIENCE = 2.5;
/** How far a part moves when the flower nods, in degrees, and how much later each of them does. */
const NOD = [0, 7, -4.5, 3, -1.8, 0.9, 0];
const NODS = { duration: 1300, easing: "ease-in-out" };
const LATER = 26;

const parts = [...petals, ...stamens];

/** Every sheet is drawn around the heart of the flower. */
const fit = (sheet: string) => ({ width }: Place) => {
  const scale = width / plant.width;
  return { file, sheet, scale, x: plant.heart[0] * scale, y: plant.heart[1] * scale };
};
const roomy = (place: Place) => (place.room < ROOMY ? null : fit("leaf")(place));

export function Lily() {
  const place = useRef<HTMLDivElement>(null);
  const flower = useRef<HTMLDivElement>(null);
  const heart = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLElement | null)[]>([]);
  const frame = useRef(0);
  const [moment, set] = useState<"stem" | "bud" | "opens" | "open">("stem");
  const scale = useWidth(place) / plant.width;

  const stemmed = useCallback(() => {
    set(theStage().hurry || matchMedia("(prefers-reduced-motion: reduce)").matches ? "open" : "bud");
  }, []);

  const bloom = useCallback(() => {
    const show = (seconds: number) => {
      const { bud, heart: middle, petals, stamens } = bloomAt(seconds);
      flower.current!.style.transform = `scale(${bud.toFixed(3)})`;
      heart.current!.style.transform = `scale(${middle.toFixed(3)})`;
      [...petals, ...stamens].forEach((held, i) => hold(items.current[i]!.style, parts[i].axis, held));
    };
    let began = performance.now();
    let waited = 0;
    const look = (now: number) => {
      if (!flower.current) return;
      if (waited < PATIENCE && flower.current.querySelectorAll("canvas").length <= parts.length) {
        waited += Math.max(0, now - began) / 1000;
        began = now;
      }
      const seconds = Math.max(0, now - began) / 1000;
      show(seconds);
      if (seconds < OPEN) frame.current = requestAnimationFrame(look);
      else set("open");
    };
    show(0);
    set("opens");
    frame.current = requestAnimationFrame(look);
  }, []);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  // It opens where somebody can see it
  useEffect(() => {
    if (moment !== "bud") return;
    const watch = new IntersectionObserver(([{ isIntersecting }]) => isIntersecting && bloom());
    watch.observe(flower.current!);
    return () => watch.disconnect();
  }, [moment, bloom]);

  const nod = useCallback(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    items.current.forEach((it, i) => {
      const { side } = parts[i];
      it?.animate({ transform: NOD.map((turn) => `rotate(${turn * side}deg)`) }, { ...NODS, delay: LATER * i });
    });
  }, []);

  const open = moment === "open";
  useEffect(() => {
    const mail = open && place.current?.closest("footer")?.querySelector<HTMLElement>('a[href^="mailto:"]');
    if (!mail) return;
    mail.addEventListener("pointerenter", nod);
    mail.addEventListener("focus", nod);
    return () => {
      mail.removeEventListener("pointerenter", nod);
      mail.removeEventListener("focus", nod);
    };
  }, [open, nod]);

  return (
    <div aria-hidden="true" className="absolute inset-y-0 left-[calc(100%-var(--lily-side))] w-0 print:hidden">
      <div ref={place} className="absolute bottom-0 left-[calc(-132*var(--lily))] top-[calc(var(--lily-top)-150*var(--lily))] w-[calc(300*var(--lily))]">
        <Art
          className="h-full"
          pieces={[
            { part: "drawn", options: fit("stem"), seed: 1, wait: 0.2, lasts: 1.1, onDone: stemmed, onFail: stemmed },
            { part: "drawn", options: roomy, seed: 1, wait: 0.8, lasts: 0.5 },
          ]}
        />
      </div>
      <div ref={flower} className={`absolute left-0 top-[--lily-top] h-0 w-0 ${moment === "stem" || moment === "bud" ? "invisible" : ""}`}>
        {parts.map(({ sheet }, i) => (
          <Cutout key={sheet} ref={(it) => void (items.current[i] = it)} file={file} sheet={sheet} scale={scale} />
        ))}
        <Cutout ref={heart} file={file} sheet="heart" scale={scale} />
        {moment === "open" && (
          <div
            className="absolute left-[calc(-95*var(--lily))] top-[calc(-130*var(--lily))] h-[calc(170*var(--lily))] w-[calc(200*var(--lily))] rounded-[50%]"
            onPointerEnter={nod}
          />
        )}
      </div>
    </div>
  );
}

/** Lays a part where it is just now. It is stretched along its own middle line. */
function hold(style: CSSStyleDeclaration, axis: number, { turn, long, wide, seen }: Held): void {
  const still = !turn && long === 1 && wide === 1;
  style.transform = still ? "" : `rotate(${(axis + turn).toFixed(2)}deg) scale(${long.toFixed(3)}, ${wide.toFixed(3)}) rotate(${-axis.toFixed(2)}deg)`;
  style.visibility = seen ? "" : "hidden";
}
