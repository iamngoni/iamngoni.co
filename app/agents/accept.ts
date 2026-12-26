//
//  iamngoni.dev
//  accept.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Which form of a page somebody asks for. Claude Code, Cursor, Copilot and OpenCode name Markdown in their
 * Accept header, and browsers never do. Whoever does not name it gets the drawn page, as always.
 */

/** How much each kind of answer is wanted, from 0 to 1. A number that makes no sense counts as 0. */
function wishesIn(accept: string): Map<string, number> {
  const wishes = new Map<string, number>();
  for (const wish of accept.toLowerCase().split(",")) {
    const [kind, ...settings] = wish.split(";").map((text) => text.trim());
    const weight = settings.map((text) => text.match(/^q\s*=(.*)$/)?.[1]).find((text) => text !== undefined);
    const wanted = weight === undefined ? 1 : Math.min(1, Number(weight) || 0);
    if (kind) wishes.set(kind, Math.max(wishes.get(kind) ?? 0, wanted));
  }
  return wishes;
}

/** Most programs name both forms without saying which one they like better. They can do more with Markdown. */
export function wantsMarkdown(accept: string | null): boolean {
  const wishes = wishesIn(accept ?? "");
  const markdown = wishes.get("text/markdown") ?? 0;
  const page = wishes.get("text/html") ?? wishes.get("text/*") ?? wishes.get("*/*") ?? 0;
  return markdown > 0 && markdown >= page;
}
