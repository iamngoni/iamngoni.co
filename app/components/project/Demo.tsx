//
//  iamngoni.dev
//  Demo.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * An app that runs on this page. Before that it is a pencil drawing on a drawn phone, with its bird on
 * top; while it loads, its colours come down over the drawing. On a phone the running app takes the
 * whole window, with a strip on top to stop it, and going back stops it as well.
 */
import { useLocation, useNavigate, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { megabytesOf } from "~/lib/demos";
import { useProgress } from "~/lib/progress";
import { linksOf, nameOf, type Project } from "~/lib/projects";
import { useRunner, type Phase } from "~/lib/runner";
import { useWide } from "~/lib/wide";
import { Device } from "./Device";
import { Links } from "./Links";

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** Set while an app fills the window of a phone. */
    app?: number;
  }
}

const NOTES: Record<Phase, (project: Project) => string> = {
  still: () => "A Flutter app, compiled for the browser. There’s nothing to install.",
  starting: ({ id }) => `The app is ${Math.round(megabytesOf(id))} MB, so this can take a moment.`,
  running: () => "It’s running. Everything you press here is real.",
  failed: (project) => `${nameOf(project)} did not start. Your connection may have dropped while it was loading.`,
};

/** `children` are the words about the project. They stand above the buttons. */
export function Demo({ project, children }: { project: Project; children: ReactNode }) {
  const button = useRef<HTMLButtonElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const room = useRef<HTMLDivElement>(null);
  /** Its colours have come all the way down, so the running app can take over. */
  const [coloured, setColoured] = useState(false);

  const goTo = useProgress((share) => {
    button.current?.style.setProperty("--share", `${share * 100}%`);
    if (picture.current) picture.current.style.clipPath = tornAt(picture.current, share);
    if (share === 1) setColoured(true);
  });
  const { phase: real, frame, start, stop } = useRunner(goTo);
  const ready = real === "running" && coloured;
  /** Until the colours have arrived it is still starting. */
  const phase = real === "running" && !coloured ? "starting" : real;
  const alive = phase === "starting" || phase === "running";

  useEffect(() => {
    if (alive) return;
    goTo(0);
    setColoured(false);
  }, [alive, goTo]);

  const press = () => {
    if (phase === "running") return void room.current?.requestFullscreen?.().catch(() => undefined);
    if (phase === "starting") return;
    goTo(0.02);
    start();
  };
  const halt = useCallback(() => {
    stop();
    button.current?.focus({ preventScroll: true });
  }, [stop]);
  const { open, leave } = useOwnWindow(ready, halt);

  return (
    <>
      <div>
        {children}
        <Links className="mt-[26px] lg:mt-8" links={linksOf(project)}>
          <button
            ref={button}
            type="button"
            className="button ring-focus min-w-[142px] max-sm:min-w-[160px]"
            aria-disabled={phase === "starting" || undefined}
            onClick={press}
          >
            {LABELS[phase]}
          </button>
          {alive && (
            <button type="button" className="link reach ring-focus mt-1.5" onClick={halt}>
              Stop
            </button>
          )}
        </Links>
        <p
          className="mt-5 max-w-[270px] text-[16px] leading-[1.45] text-soft [text-wrap:balance] lg:mt-6 lg:max-w-[400px] lg:text-[17px] lg:leading-normal"
          role="status"
        >
          {NOTES[phase](project)}
        </p>
      </div>
      <Device
        project={project}
        phase={phase}
        ready={ready}
        open={open}
        room={room}
        picture={picture}
        frame={frame}
        onLeave={leave}
      />
    </>
  );
}

const LABELS: Record<Phase, string> = {
  still: "Run it here",
  starting: "Starting...",
  running: "Full screen",
  failed: "Try again",
};

/** The colours have an edge like torn paper. `share` is how much of the picture can be seen. */
function tornAt(picture: HTMLElement, share: number): string {
  const { clientWidth: width, clientHeight: height } = picture;
  const depth = 15;
  const y = share * (height + 2 * depth) - depth;
  const edge: string[] = [];
  for (let x = width; x > -4; x -= 4) {
    edge.push(`${Math.max(0, x)}px ${(y + 9 * Math.sin(x / 17) + 5 * Math.sin(x / 6.1)).toFixed(1)}px`);
  }
  return `polygon(0 0, ${width}px 0, ${edge.join(", ")})`;
}

/** On a phone a running app is like a page of its own: it opens by itself, and going back closes it. */
function useOwnWindow(ready: boolean, halt: () => void) {
  const wide = useWide(900);
  const { history } = useRouter();
  const go = useNavigate();
  const here = useLocation({ select: ({ state }) => state.app });
  const [opened, setOpened] = useState<number>();
  const wanted = ready && !wide;

  useEffect(() => {
    if (!wanted) return;
    const own = Date.now();
    setOpened(own);
    void go({ to: ".", state: { app: own }, resetScroll: false });
  }, [wanted, go]);

  const open = wanted && opened !== undefined && here === opened;
  const was = useRef(false);
  useEffect(() => {
    if (was.current && !open) halt();
    was.current = open;
  }, [open, halt]);

  const leave = useCallback(() => history.back(), [history]);
  return { open, leave };
}
