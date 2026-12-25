//
//  iamngoni.dev
//  EightBirds.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The eight Flutter apps that run in the browser, one for each of the eight stone birds. */
import { demos } from "~/lib/demos";
import { Birds } from "../pencil/Birds";
import { Drawing } from "../pencil/Drawing";
import { Title } from "../pencil/Title";

export function EightBirds() {
  return (
    <Drawing className="px-edge pt-20 lg:pt-[calc(126*var(--u))]" aria-labelledby="birds">
      <Title id="birds" big={64} small={45} className="max-lg:max-w-[calc(330*var(--p))]" perch={[0, 0.52]}>
        Eight apps run right here
      </Title>
      <p className="mt-2.5 max-w-[340px] text-[16px] text-soft lg:mt-3 lg:max-w-none lg:text-[17px]">
        Flutter apps, compiled for the browser. Pick a bird to open its app, there’s nothing to install.
      </p>
      <Birds apps={demos} perch className="mt-9 lg:-mx-[12px] lg:mt-[calc(30*var(--u))] lg:grid-cols-8" />
    </Drawing>
  );
}
