//
//  iamngoni.dev
//  ErrorPage.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Shown when a page fails to load. If the site was updated under an open page, it reloads once by itself first. */
import {
  isModuleImportError,
  refreshAfterStaleAssetError,
} from "~/lib/stale-assets";

export function ErrorPage({ error }: { error: unknown }) {
  const siteWasUpdated = isModuleImportError(error);

  if (siteWasUpdated && refreshAfterStaleAssetError()) return null;

  return (
    <main className="min-h-screen bg-portfolio-ivory px-6 py-10 text-portfolio-ink">
      <div className="mx-auto max-w-3xl">
        <h1 className="font-display text-5xl">Something went wrong</h1>
        <p className="mt-4 text-portfolio-soft">
          {siteWasUpdated
            ? "The site updated while this page was open. Refresh the page to load the latest version."
            : "The page could not be loaded."}
        </p>
      </div>
    </main>
  );
}
