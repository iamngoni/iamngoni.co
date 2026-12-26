//
//  iamngoni.dev
//  baobab.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** All projects as one tree: every kind is a limb, every project one of its branches, and the featured ones carry fruit. */
import { inFilter, KINDS, projects, type Filter, type Kind, type Project } from "./projects";

/** Big and small limbs take turns from left to right, so that the tree stands upright. A new kind grows on the right. */
const LIMBS: readonly Kind[] = ["library", "service", "tablet", "desktop", "cli", "mobile", "contribution", "web"];

const kinds = [...new Set([...LIMBS, ...(Object.keys(KINDS) as Kind[])])];
const limbs = kinds.map((kind) => projects.filter(({ type }) => type === kind)).filter(({ length }) => length > 0);

/** The projects in the order of their branches, from the left side of the crown to the right one. */
export const grove: readonly Project[] = limbs.flat();

const byAge = [...grove].sort((a, b) => a.course - b.course);

/** What the pencil has to know: how many branches a limb has, when each of them comes, and which ones carry fruit. */
export const plan = {
  counts: limbs.map(({ length }) => length),
  turns: grove.map((project) => byAge.indexOf(project)),
  fruits: grove.flatMap(({ featured }, i) => (featured ? [i] : [])),
};

/** The branches that a filter leaves. Without a filter there is nothing to point out. */
export const chosenBy = (filter: Filter): number[] =>
  filter === "all" ? [] : grove.flatMap((project, i) => (inFilter(project, filter) ? [i] : []));
