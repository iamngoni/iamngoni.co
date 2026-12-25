//
//  iamngoni.dev
//  ErrorPage.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Shown when a page fails to load: a wall that has come down in the middle. If the site was updated under
 * an open page, it reloads once by itself first.
 */
import { Link } from "@tanstack/react-router";
import { isModuleImportError, refreshAfterStaleAssetError } from "~/lib/stale-assets";
import type { Piece } from "~/pencil/stage";
import { Art, Drawing } from "./pencil/Drawing";
import { Title } from "./pencil/Title";
import { Footer } from "./shell/Footer";

/** The wall on a wide screen and on a phone. The ground is the lower edge of the picture. */
const BIG = { from: 0, to: 694, height: 430, gap: [210, 490] as const, course: 16.5, fallen: 17 };
const SMALL = { from: 0, to: 462, height: 236, gap: [138, 330] as const, course: 14.5, fallen: 11 };

const wall: Piece = {
  part: "breach",
  options: ({ width, height, room }) => {
    const own = room < 900 ? SMALL : BIG;
    return { ...own, ground: height, scale: width / own.to };
  },
  seed: 5,
  lasts: 2,
};

export function ErrorPage({ error }: { error: unknown }) {
  const siteWasUpdated = isModuleImportError(error);

  if (siteWasUpdated && refreshAfterStaleAssetError()) return null;

  return (
    <>
      <main id="page">
        <Drawing
          as="div"
          className="px-edge pt-[calc(118*var(--p))] lg:flex lg:justify-between lg:pt-[calc(164*var(--u))]"
          bleed={{ left: 40, right: 60, bottom: 64 }}
        >
          <div>
            <Title as="h1" big={92} small={56} lasts={0.7} className="!leading-[1.071] lg:!leading-[1.022]">
              {[{ text: "Something" }, { text: "went wrong", from: 0.3 }]}
            </Title>
            <p className="mt-4 max-w-[350px] text-[17.5px] lg:mt-6 lg:max-w-[440px] lg:text-[19px]">
              {siteWasUpdated
                ? "The site updated while this page was open. Refresh the page to load the latest version."
                : "The page could not be loaded."}
            </p>
            <div className="mt-6 flex items-baseline gap-7 lg:mt-8 lg:gap-[34px]">
              <button type="button" className="button ring-focus" onClick={() => location.reload()}>
                {siteWasUpdated ? "Refresh" : "Try again"}
              </button>
              <Link to="/" className="link reach ring-focus">
                Go home
              </Link>
            </div>
          </div>
          <Art
            className="mt-[calc(70*var(--p))] h-[calc(236*var(--p))] w-[calc(462*var(--p))] max-lg:-ml-[calc(50*var(--p))] lg:-mr-[calc(80*var(--u))] lg:mt-[calc(166*var(--u))] lg:h-[calc(430*var(--u))] lg:w-[calc(694*var(--u))] lg:shrink-0"
            label="A pencil drawing of a dry stone wall that has come down in the middle. Its stones lie in the grass."
            pieces={[wall]}
          />
        </Drawing>
      </main>
      <Footer className="mt-[96px] lg:mt-[120px]" wall={false} />
    </>
  );
}
