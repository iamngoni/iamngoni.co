//
//  iamngoni.dev
//  router.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The router for both the server and the browser, with what is shown when a page is missing or fails. */
import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { ErrorPage } from "~/components/ErrorPage";
import { NotFoundPage } from "~/components/NotFoundPage";
import { routeTree } from "./routeTree.gen";

export function createRouter() {
  const router = createTanStackRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultErrorComponent: ErrorPage,
    defaultNotFoundComponent: NotFoundPage,
  });

  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createRouter>;
  }
}
