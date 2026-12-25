//
//  iamngoni.dev
//  steps.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** How something gets made, from a note to a release: every step with the tools for it, and the machines. */
import type { Machine } from "~/pencil/makers/machines";

export interface Tool {
  name: string;
  /** What it is there for, in as few words as possible. */
  does: string;
  /** The page about it, when I made it myself. */
  own?: string;
}

export interface Step {
  title: string;
  tools: readonly Tool[];
}

export const steps: readonly Step[] = [
  { title: "Write it down", tools: [{ name: "Kanso", does: "notes and tasks", own: "kanso" }] },
  { title: "Draw it", tools: [{ name: "Zoba", does: "screens", own: "zoba" }] },
  {
    title: "Build it",
    tools: [
      { name: "T3 Code", does: "runs the agents" },
      { name: "Rex", does: "terminal" },
      { name: "Claude Code", does: "agent" },
      { name: "Codex", does: "agent" },
      { name: "codex-router", does: "picks the model", own: "codex-router" },
      { name: "Zed", does: "editor" },
    ],
  },
  {
    title: "Try it",
    tools: [
      { name: "Mac Computer Use", does: "clicks through the app", own: "mac-computer-use" },
      { name: "OrbStack", does: "containers" },
      { name: "Bruno", does: "API calls" },
      { name: "DataGrip", does: "databases" },
    ],
  },
  {
    title: "Save it",
    tools: [
      { name: "GitWhisper", does: "commit messages", own: "gitwhisper" },
      { name: "Lockr", does: "keeps the keys" },
    ],
  },
  {
    title: "Ship it",
    tools: [
      { name: "Cloudflare", does: "web and servers" },
      { name: "Xcode Cloud", does: "iPhone builds" },
      { name: "App stores", does: "phones and Macs" },
    ],
  },
];

export const ownTools = steps.flatMap(({ tools }) => tools).filter(({ own }) => own);

export const machines: readonly { machine: Machine; name: string; does: string }[] = [
  { machine: "macbook", name: "MacBook Pro", does: "I write on it" },
  { machine: "mini", name: "Mac mini", does: "runs my servers" },
  { machine: "hp", name: "HP with Ubuntu", does: "builds for Linux" },
];
