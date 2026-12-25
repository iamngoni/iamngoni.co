//
//  iamngoni.dev
//  NotFoundPage.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** What a visitor sees at an address where nothing is. The route that shows it answers with a real 404. */
import { Link } from "@tanstack/react-router";

export function NotFoundPage() {
  return (
    <main className="min-h-screen bg-portfolio-ivory px-6 py-10 text-portfolio-ink">
      <div className="mx-auto max-w-3xl">
        <h1 className="font-display text-5xl">Not found</h1>
        <p className="mt-4 text-portfolio-soft">
          Whatever stood here has flown. The address may be mistyped, or the
          page has moved.
        </p>
        <Link
          to="/"
          className="mt-8 inline-block font-semibold text-portfolio-copper"
        >
          Go home
        </Link>
      </div>
    </main>
  );
}
