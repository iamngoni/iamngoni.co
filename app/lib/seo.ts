//
//  iamngoni.dev
//  seo.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** What search engines and shared links show about a page. Every route's `head` goes through here. */
import { defaultOgImage, pageTitle, siteName, siteUrl, twitterCreator } from "./site";

interface Page {
  /** Without the name of the site. Left out, the page carries the site's own title. */
  title?: string;
  whole?: string;
  description: string;
  path: string;
  image?: { src: string; alt?: string; width?: string; height?: string };
  article?: { date: string; tags?: readonly string[] };
  /** Search engines leave it out. */
  hidden?: boolean;
}

export function seo({ title, whole, description, path, image, article, hidden }: Page) {
  const name = whole ?? pageTitle(title ?? "");
  const url = `${siteUrl}${path === "/" ? "" : path}`;
  const picture = image ? new URL(image.src, siteUrl).toString() : defaultOgImage;
  const [width, height] = image ? [image.width ?? "1200", image.height ?? "630"] : ["1200", "630"];

  return {
    meta: [
      { title: name },
      { name: "description", content: description },
      { name: "robots", content: hidden ? "noindex, nofollow" : "index, follow" },
      { property: "og:type", content: article ? "article" : "website" },
      { property: "og:url", content: url },
      { property: "og:title", content: name },
      { property: "og:description", content: description },
      { property: "og:image", content: picture },
      { property: "og:image:width", content: width },
      { property: "og:image:height", content: height },
      { property: "og:site_name", content: siteName },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:url", content: url },
      { name: "twitter:title", content: name },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: picture },
      { name: "twitter:creator", content: twitterCreator },
      ...(image?.alt
        ? [
            { property: "og:image:alt", content: image.alt },
            { name: "twitter:image:alt", content: image.alt },
          ]
        : []),
      ...(article ? [{ property: "article:published_time", content: article.date }] : []),
      ...(article?.tags ?? []).map((tag) => ({ property: "article:tag", content: tag })),
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

/** For an address where nothing is. */
export const missing = (title: string) => ({
  meta: [{ title: pageTitle(title) }, { name: "robots", content: "noindex, follow" }],
});
