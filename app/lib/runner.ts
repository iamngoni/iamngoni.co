//
//  iamngoni.dev
//  runner.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Starts a Flutter app in a frame and says how far it is. The app comes from this site, so the page can
 * see which files have arrived and when the first picture is there. The app itself knows nothing of it.
 */
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { Size } from "./demos";

export type Phase = "still" | "starting" | "running" | "failed";

/** The files an app cannot start without, and how much of the waiting each of them is. */
const FILES: readonly (readonly [RegExp, number])[] = [
  [/\/flutter(_bootstrap)?\.js$/, 0.06],
  [/\/canvaskit\.js$/, 0.06],
  [/\/canvaskit\.wasm$/, 0.38],
  [/\/main\.dart\.js$/, 0.32],
  [/\/FontManifest\.json$/, 0.08],
];
const OPENED = 0.04;

/** From 0 to 1, by the addresses of the files that have arrived. */
export const shareOf = (files: readonly string[]): number =>
  FILES.reduce(
    (sum, [name, part]) => (files.some((file) => name.test(file.replace(/[?#].*$/, ""))) ? sum + part : sum),
    OPENED,
  );

/** Nothing new for so long means that it is not coming any more. Without a connection that is clear sooner. */
const PATIENCE = 25_000;
const OFFLINE_PATIENCE = 3_000;

/** Flutter puts its picture into the page on its own canvas. */
const hasPicture = (page: Document) =>
  Boolean(page.querySelector("flt-glass-pane")?.shadowRoot?.querySelector("canvas"));

/** The app's page. Null when the browser shows a page of its own instead, because it could not load it. */
function pageIn(frame: HTMLIFrameElement | null): Document | null | undefined {
  try {
    const page = frame?.contentWindow?.document;
    return page && page.URL !== "about:blank" ? page : undefined;
  } catch {
    return null;
  }
}

/** Whether this is a script that the app cannot do without. */
const isNeeded = (target: EventTarget | null) =>
  target !== null && "src" in target && FILES.some(([name]) => name.test(String(target.src).replace(/[?#].*$/, "")));

interface Runner {
  phase: Phase;
  frame: RefObject<HTMLIFrameElement | null>;
  start: () => void;
  stop: () => void;
}

/** `onShare` is told about every step while the app starts. */
export function useRunner(onShare: (share: number) => void): Runner {
  const [phase, setPhase] = useState<Phase>("still");
  const frame = useRef<HTMLIFrameElement>(null);
  const tell = useRef(onShare);
  useEffect(() => {
    tell.current = onShare;
  });

  useEffect(() => {
    if (phase !== "starting") return;
    let page: Document | undefined;
    let arrived = 0;
    let since = performance.now();
    const broken = (event: Event) => {
      if (isNeeded(event.target)) setPhase("failed");
    };
    const look = () => {
      const now = pageIn(frame.current);
      if (now && now !== page) {
        page = now;
        page.defaultView?.addEventListener("error", broken, true);
      }
      if (now && hasPicture(now)) {
        tell.current(1);
        setPhase("running");
        return;
      }
      const files = now?.defaultView?.performance.getEntriesByType("resource").map(({ name }) => name) ?? [];
      if (files.length > arrived) {
        arrived = files.length;
        since = performance.now();
        tell.current(shareOf(files));
      }
      const patience = navigator.onLine ? PATIENCE : OFFLINE_PATIENCE;
      if (now === null || performance.now() - since > patience) setPhase("failed");
    };
    const timer = setInterval(look, 120);
    return () => {
      clearInterval(timer);
      page?.defaultView?.removeEventListener("error", broken, true);
    };
  }, [phase]);

  const start = useCallback(() => setPhase("starting"), []);
  const stop = useCallback(() => setPhase("still"), []);
  return { phase, frame, start, stop };
}

export interface Fit extends Size {
  scale: number;
  turned: boolean;
}

/**
 * How an app fits into a room: the window it gets, how much that is made bigger or smaller, and whether
 * it lies on its side. When the room is all its own (`free`), it may also take another shape: a phone's
 * app that of the phone, a dashboard that of the room.
 */
export function fit(room: Size, app: Size, free: boolean): Fit {
  const tall = app.height > app.width;
  if (free && tall && room.width <= 560) return { ...room, scale: 1, turned: false };
  const turned = free && !tall && room.height > room.width;
  const [width, height] = turned ? [room.height, room.width] : [room.width, room.height];
  const scale = Math.min(width / app.width, height / app.height);
  return free && !tall
    ? { width: width / scale, height: height / scale, scale, turned }
    : { ...app, scale, turned };
}
