//
//  iamngoni.dev
//  Device.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The drawn phone or tablet of a demo, and the app inside of it. The frame of the app never moves in the
 * page, because it would start again: when it fills the window, only its style changes.
 */
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { birdOf, windowOf, type Size } from "~/lib/demos";
import { screenOf } from "~/lib/pictures";
import type { Project } from "~/lib/projects";
import { fit, type Phase } from "~/lib/runner";
import type { Place } from "~/pencil/stage";
import { Attach } from "../pencil/Drawing";

interface DeviceProps {
  project: Project;
  phase: Phase;
  /** The app can be seen and used. */
  ready: boolean;
  /** It fills the window of a phone. */
  open: boolean;
  room: RefObject<HTMLDivElement | null>;
  picture: RefObject<HTMLImageElement | null>;
  frame: RefObject<HTMLIFrameElement | null>;
  onLeave: () => void;
}

export function Device({ project, phase, ready, open, room, picture, frame, onLeave }: DeviceProps) {
  const place = useRef<HTMLDivElement>(null);
  const stop = useRef<HTMLButtonElement>(null);
  const tablet = project.type === "tablet";
  const alive = phase === "starting" || phase === "running";
  const { colour, sketch } = screenOf(project.demo!);

  useEffect(() => {
    if (open) stop.current?.focus();
  }, [open]);

  return (
    <div
      ref={place}
      className={`relative mx-auto mb-[44px] mt-[150px] lg:mt-[calc(119*var(--u))] ${
        tablet
          ? "aspect-[8/5] w-[calc(298*var(--p))] lg:mx-0 lg:w-full"
          : "aspect-[270/584] w-[calc(220*var(--p))] lg:ml-[calc(172*var(--u))] lg:w-[calc(270*var(--u))]"
      }`}
    >
      <Attach to={place} pieces={piecesOf(project, sketch, tablet)} />
      <div
        ref={room}
        className={`app-room ${open ? "open" : "absolute inset-0 overflow-hidden"}`}
        style={{ "--corner": tablet ? "2.78% / 4.44%" : "10.74% / 4.97%" } as CSSProperties}
        {...(open && {
          role: "dialog",
          "aria-modal": true,
          "aria-label": project.title,
          onKeyDown: ({ key }: { key: string }) => key === "Escape" && onLeave(),
        })}
      >
        {open && (
          <div className="flex h-[51px] items-center justify-between px-5 pt-[env(safe-area-inset-top)]">
            <span className="font-bold">{project.title}</span>
            <button ref={stop} type="button" className="link reach ring-focus" onClick={onLeave}>
              Stop
            </button>
          </div>
        )}
        {alive && !open && (
          <img ref={picture} src={colour} alt="" className="absolute inset-0 h-full w-full" style={{ clipPath: "inset(0 0 100% 0)" }} />
        )}
        {alive && <App project={project} ready={ready} open={open} frame={frame} />}
      </div>
    </div>
  );
}

function App({ project, ready, open, frame }: Pick<DeviceProps, "project" | "ready" | "open" | "frame">) {
  const area = useRef<HTMLDivElement>(null);
  const [room, measure] = useState<Size & { full: boolean }>();
  useEffect(() => {
    const own = area.current;
    if (!own) return;
    const look = () =>
      measure({
        width: own.clientWidth,
        height: own.clientHeight,
        full: document.fullscreenElement?.contains(own) ?? false,
      });
    const watch = new ResizeObserver(look);
    watch.observe(own);
    return () => watch.disconnect();
  }, []);

  const app = windowOf(project);
  const { width, height, scale, turned } = fit(room ?? app, app, open || (room?.full ?? false));
  return (
    <div ref={area} className={`absolute inset-x-0 bottom-0 overflow-hidden ${open ? "top-[51px]" : "top-0"}`}>
      {room && (
        <iframe
          ref={frame}
          src={`/apps/${project.demo}/`}
          title={project.title}
          allow="fullscreen; geolocation; clipboard-write"
          tabIndex={ready ? undefined : -1}
          aria-hidden={!ready || undefined}
          className={`absolute left-1/2 top-1/2 max-w-none border-0 transition-opacity duration-300 ${ready ? "" : "pointer-events-none opacity-0"}`}
          style={{
            width,
            height,
            transform: `translate(-50%, -50%) ${turned ? "rotate(90deg) " : ""}scale(${scale})`,
          }}
        />
      )}
    </div>
  );
}

/** One unit of the wide layout, as `--u` in global.css. */
const unitOf = (room: number) => Math.min(1, room / 1440);

function piecesOf(project: Project, sketch: string, tablet: boolean) {
  const bird = birdOf(project.id);
  /** How far the device reaches past its screen. */
  const rim = (width: number) => 11 * (tablet ? Math.max(0.6, width / 540) : width / 270);
  const screen = ({ width, height }: Place) => [0, 0, width, height] as const;
  return [
    {
      part: "leads" as const,
      seed: 121,
      lasts: 0.5,
      options: ({ element, width, height, room, boxOf }: Place) => {
        const y = height + rim(width);
        const [left, , right] = boxOf(element.closest(".drawing")!);
        const [before, after] = tablet ? [72, 86] : [184, 236];
        const u = unitOf(room);
        const line = room < 900 ? [left + 6, y, right - 6, y] : [-before * u, y, width + after * u, y];
        return { lines: [line, [width / 2, y, width / 2, y + 29]] };
      },
    },
    {
      part: "handset" as const,
      seed: 122,
      from: 0.25,
      lasts: 1.4,
      options: (place: Place) => ({ screen: screen(place), tablet }),
    },
    {
      part: "app" as const,
      seed: 123,
      from: 0.7,
      lasts: 1.9,
      options: (place: Place) => ({ file: sketch, screen: screen(place), tablet }),
    },
    {
      part: "perched" as const,
      seed: 80 + bird,
      from: 1,
      lasts: 1.2,
      options: ({ width, room }: Place) => ({
        index: bird,
        x: width * 0.52,
        ground: -rim(width),
        scale: room < 900 ? ((tablet ? 0.74 : 0.82) * Math.min(room, 560)) / 402 : 0.92 * unitOf(room),
      }),
    },
  ];
}
