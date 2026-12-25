//
//  iamngoni.dev
//  Copy.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Copies a text, and says for a moment that it did. */
import { useEffect, useState } from "react";

const SAYS = { ready: "Copy", copied: "Copied", failed: "Not copied" } as const;

export function Copy({ text, what, className = "" }: { text: string; /** What is copied, for people who cannot see it. */ what: string; className?: string }) {
  const [state, set] = useState<keyof typeof SAYS>("ready");
  useEffect(() => {
    if (state === "ready") return;
    const timer = setTimeout(() => set("ready"), 1800);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      set("copied");
    } catch {
      set("failed");
    }
  };
  return (
    <button type="button" className={`link reach ring-focus ${className}`} onClick={copy}>
      <span aria-live="polite">{SAYS[state]}</span>
      <span className="sr-only"> {what}</span>
    </button>
  );
}
