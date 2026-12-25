//
//  iamngoni.dev
//  CodeBlock.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Code in a post, cut into a stone. Where a line is longer than the stone, the code can be pulled along;
 * on a phone the stone then stays open on the right.
 */
import { isValidElement, useEffect, useRef, useState, type ReactNode } from "react";
import type { Place } from "~/pencil/stage";
import { Copy } from "../Copy";
import { Art, Drawing } from "../pencil/Drawing";

const NAMES: Record<string, string> = {
  bash: "Terminal",
  sh: "Terminal",
  shell: "Terminal",
  dart: "Dart",
  json: "JSON",
  kotlin: "Kotlin",
  md: "Brief",
  python: "Python",
  rust: "Rust",
  sql: "SQL",
  swift: "Swift",
  toml: "TOML",
  ts: "TypeScript",
  tsx: "TypeScript",
  typescript: "TypeScript",
  yaml: "YAML",
};

const textOf = (node: ReactNode): string => {
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return typeof node === "string" || typeof node === "number" ? String(node) : "";
};

const languageOf = (node: ReactNode) =>
  isValidElement<{ className?: string }>(node)
    ? (node.props.className?.match(/language-([\w-]+)/)?.[1] ?? "")
    : "";

const stone = ({ width, height }: Place) => ({
  tone: 0.12,
  width: 1.5,
  at: 0,
  lasts: 0.75,
  words: [8, 5, width - 6, height - 12] as const,
});

/** Whether a line is longer than the text beside it, and whether there is more of it on the right. */
function useLongLines() {
  const ref = useRef<HTMLPreElement>(null);
  const [long, setLong] = useState(false);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const pre = ref.current;
    const code = pre?.firstElementChild;
    const column = pre?.closest(".post");
    if (!pre || !code || !column) return;
    const look = () => {
      setLong(code.getBoundingClientRect().width > column.clientWidth + 2);
      setMore(pre.scrollLeft + pre.clientWidth < pre.scrollWidth - 2);
    };
    const watch = new ResizeObserver(look);
    for (const element of [pre, code, column]) watch.observe(element);
    pre.addEventListener("scroll", look, { passive: true });
    return () => {
      watch.disconnect();
      pre.removeEventListener("scroll", look);
    };
  }, []);
  return { ref, long, more };
}

export function CodeBlock({ children }: { children?: ReactNode }) {
  const { ref, long, more } = useLongLines();
  const name = NAMES[languageOf(children)];
  return (
    <Drawing as="figure" className={`code ${long ? "long" : ""}`}>
      <Art pieces={[{ part: "slab", options: stone, seed: textOf(children).length, lasts: 0.6 }]}>
        <figcaption className="flex items-baseline justify-between text-[15px] leading-5">
          <span className="text-soft">{name}</span>
          <Copy text={textOf(children).replace(/\n$/, "")} what="this code" />
        </figcaption>
        <pre
          ref={ref}
          data-more={more || undefined}
          {...(long && { tabIndex: 0, role: "region", "aria-label": name ? `Code, ${name}` : "Code" })}
        >
          {children}
        </pre>
      </Art>
    </Drawing>
  );
}
