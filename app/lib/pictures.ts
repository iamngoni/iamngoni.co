//
//  iamngoni.dev
//  pictures.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * What projects look like: the first page of a website, and the first screen of an app in colour and as
 * the pencil draws it. The design's scripts make these files (pictures_for_site.py, apps_for_site.py).
 */
const sites = import.meta.glob<string>("/content/pictures/*.webp", {
  query: "?url",
  import: "default",
  eager: true,
});
const screens = import.meta.glob<string>("/content/pictures/apps/*.webp", {
  query: "?url",
  import: "default",
  eager: true,
});
const sketches = import.meta.glob<string>("/app/pencil/apps/*.json", {
  query: "?url",
  import: "default",
  eager: true,
});

/** The picture for a laptop, if there is one. */
export const pictureOf = (id: string): string | undefined => sites[`/content/pictures/${id}.webp`];

/** The first screen of the app in this folder of public/apps. */
export const screenOf = (folder: string) => ({
  colour: screens[`/content/pictures/apps/${folder}.webp`],
  sketch: sketches[`/app/pencil/apps/${folder}.json`],
});
