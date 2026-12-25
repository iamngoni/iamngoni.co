//
//  iamngoni.dev
//  Choice.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * One of several links to parts of the same page. The router calls every link to the open page the
 * current one, so these say themselves which of them is.
 */
import { createLink } from "@tanstack/react-router";
import type { ComponentPropsWithRef } from "react";

interface ChoiceProps extends ComponentPropsWithRef<"a"> {
  current: false | "true" | "location";
}

export const Choice = createLink(({ current, ...link }: ChoiceProps) => (
  <a {...link} aria-current={current || undefined} />
));
