//
//  iamngoni.dev
//  $.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Every address that no other route knows. It always answers with a 404 that search engines leave out. */
import { createFileRoute, notFound } from "@tanstack/react-router";
import { NotFoundPage } from "~/components/NotFoundPage";
import { pageTitle } from "~/lib/site";

export const Route = createFileRoute("/$")({
  loader: () => {
    throw notFound();
  },
  head: () => ({
    meta: [
      { title: pageTitle("Not found") },
      { name: "robots", content: "noindex, follow" },
    ],
  }),
  notFoundComponent: NotFoundPage,
});
