//
//  iamngoni.dev
//  LivingBird.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The bird on top of the tower. When somebody scrolls, it comes along. See app/bird. */
import { useEffect, useRef } from "react";

export function LivingBird() {
  const room = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    void import("~/bird/bird").then(({ Bird }) => {
      if (gone || !room.current || !canvas.current) return;
      const bird = new Bird(room.current, canvas.current);
      stop = () => bird.stop();
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, []);
  return (
    <div ref={room} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-clip print:hidden">
      <canvas ref={canvas} width={0} height={0} className="wash absolute left-0 top-0 max-w-none will-change-transform" />
    </div>
  );
}
