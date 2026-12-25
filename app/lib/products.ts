//
//  iamngoni.dev
//  products.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The nine projects that come first on the home page, and what each of them is shown on. */
import { weeksOf } from "./activity";
import { projectOf, type Project } from "./projects";

export interface Product {
  project: Project;
  phone: boolean;
  /** The names of its pictures, one for each device. */
  screens: readonly string[];
  weeks: readonly number[];
}

function product(id: string, on: "laptop" | "phone" = "laptop", screens: readonly string[] = [id]): Product {
  const project = projectOf(id);
  const weeks = weeksOf(id);
  if (!project || !weeks) throw new Error(`"${id}" has no page or no commits yet`);
  return { project, phone: on === "phone", screens, weeks };
}

/** Every row is one piece of wall. Some products share theirs with another one. */
export const rowsOfProducts: readonly (readonly Product[])[] = [
  [product("dueo", "phone", ["dueo", "dueo-goals"])],
  [product("kanso")],
  [product("zoba")],
  [product("heimdall"), product("rerout")],
  [product("mac-computer-use")],
  [product("otis", "phone"), product("pushlog", "phone")],
  [product("gridops")],
];
