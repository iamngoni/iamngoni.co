//
//  iamngoni.dev
//  demos.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The eight apps that run in the browser. Each has one of the eight stone birds, and always the same one. */
import { projectOf, type Project } from "./projects";

/** In the order of the birds, with the megabytes that travel before the app shows something. */
const APPS: readonly (readonly [string, number])[] = [
  ["ecocash-ui", 2.3],
  ["parkade", 2.7],
  ["marketstack", 3.9],
  ["x-hwindi", 3.7],
  ["shopperschoice", 3.4],
  ["lingua", 2.5],
  ["car-dash", 2.4],
  ["car-dash-2", 3.5],
];

export const demos = APPS.map(([id]) => projectOf(id)).filter((project): project is Project =>
  Boolean(project?.demo),
);

/** Which bird belongs to a project, or -1. */
export const birdOf = (id: string) => APPS.findIndex(([app]) => app === id);

export const megabytesOf = (id: string) => APPS[birdOf(id)]?.[1] ?? 0;

export interface Size {
  width: number;
  height: number;
}

/** The window an app was made for. The two dashboards belong into a car. */
export const windowOf = ({ type }: Project): Size =>
  type === "tablet" ? { width: 1112, height: 695 } : { width: 390, height: 844 };
