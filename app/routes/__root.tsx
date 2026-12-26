//
//  iamngoni.dev
//  __root.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The frame of every page: what the browser and search engines need to know, and the header. */
import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";
import appCss from "../global.css?url";
import { ErrorPage } from "~/components/ErrorPage";
import { Header } from "~/components/shell/Header";
import { defaultOgImage, defaultTitle, github, listForPrograms, role, siteName, siteUrl } from "~/lib/site";

/**
 * Runs before anything is painted. The class makes headings wait for the pencil, and goes away again
 * when no pencil comes within four seconds.
 */
const WAIT_FOR_PENCIL =
  '(function(h){h.classList.add("pencil");setTimeout(function(){h.dataset.drawing||h.classList.remove("pencil")},4e3)})(document.documentElement)';

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: siteName,
  url: siteUrl,
  image: `${siteUrl}/images/ngoni-home.jpg`,
  jobTitle: role,
  worksFor: { "@type": "Organization", name: "CodeCraft Solutions", url: "https://codecraftsolutions.co.za" },
  sameAs: [
    github,
    "https://twitter.com/iamngoni",
    "https://www.linkedin.com/in/ngonidzashe-mangudya-ba084a174/",
    "https://pub.dev/publishers/iamngoni.co.zw",
  ],
  knowsAbout: ["Flutter", "Dart", "Mobile Development", "Backend Development", "Software Engineering"],
};

const font = (name: string) => ({
  rel: "preload",
  as: "font",
  type: "font/woff2",
  href: `/fonts/${name}.woff2`,
  crossOrigin: "anonymous" as const,
});

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: defaultTitle },
      { name: "theme-color", content: "#f8f8f6" },
      { name: "author", content: siteName },
      { property: "og:locale", content: "en_US" },
      { property: "og:image", content: defaultOgImage },
    ],
    links: [
      font("familjen"),
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32x32.png" },
      { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16x16.png" },
      { rel: "icon", sizes: "48x48", href: "/favicon.ico" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/site.webmanifest" },
      { rel: "describedby", type: "text/plain", href: listForPrograms },
    ],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(person) }],
  }),
  component: () => (
    <Page>
      <Outlet />
    </Page>
  ),
  errorComponent: ({ error }) => (
    <Page>
      <ErrorPage error={error} />
    </Page>
  ),
});

function Page({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: WAIT_FOR_PENCIL }} />
      </head>
      <body>
        <div className="relative overflow-x-clip">
          <Header />
          {children}
        </div>
        <Scripts />
      </body>
    </html>
  );
}
