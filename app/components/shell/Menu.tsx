//
//  iamngoni.dev
//  Menu.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The menu of a phone: the four pages are the stones of a small wall, and the open one is blue. */
import { Link, useRouterState } from "@tanstack/react-router";
import { useRef, useState, type MouseEvent } from "react";
import { Art, Drawing } from "~/components/pencil/Drawing";
import { useStone } from "~/components/pencil/Stone";
import { elsewhere, mail, pages } from "~/lib/site";
import { ContactLink } from "./Contact";
import { Name } from "./Name";

/** How wide each stone of a row is, as in a wall: no joint over a joint. */
const WIDE = ["41%", "59%", "33.5%", "66.5%"];
const TONES = [0.32, 0.5, 0.24, 0.44];

export function Menu() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<"by key" | "by hand">();
  const show = ({ currentTarget }: MouseEvent<HTMLButtonElement>) => {
    const byKey = currentTarget.matches(":focus-visible");
    dialog.current?.showModal();
    setOpen(byKey ? "by key" : "by hand");
  };
  const hide = () => dialog.current?.close();

  return (
    <div className="lg:hidden">
      <button
        type="button"
        className="link reach ring-focus mt-2 text-[17px]"
        aria-haspopup="dialog"
        aria-expanded={Boolean(open)}
        onClick={show}
      >
        Menu
      </button>
      <dialog
        ref={dialog}
        onClose={() => setOpen(undefined)}
        aria-label="Menu"
        className="m-0 h-[100dvh] max-h-none w-full max-w-none overflow-y-auto bg-paper text-ink outline-none"
      >
        {open && <Opened hide={hide} byKey={open === "by key"} />}
      </dialog>
    </div>
  );
}

/** Only somebody with a keyboard has to see where it is. */
function Opened({ hide, byKey }: { hide: () => void; byKey: boolean }) {
  return (
    <Drawing as="div" className="min-h-full overflow-hidden px-edge pb-10 pt-[18px]">
      <div className="flex items-start justify-between" onClick={hide}>
        <Name />
        <button type="button" className="link reach ring-focus mt-2 text-[17px]" autoFocus={byKey}>
          Close
        </button>
      </div>
      <nav aria-label="Pages" className="mt-[62px]">
        <ul className="flex flex-wrap" onClick={hide}>
          {pages.map((page, i) => (
            <Page key={page.to} {...page} index={i} />
          ))}
        </ul>
        <Art
          className="-mx-edge h-[46px]"
          pieces={[{ part: "ground", options: { y: 0, grass: 3.6, tall: [6, 16], past: 3, press: 0.55 } }]}
        />
        <a href={`mailto:${mail}`} className="button ring-focus h-[62px] w-full text-[19px]">
          Email me
        </a>
        <ul className="mt-9 flex flex-wrap gap-x-[30px] gap-y-4">
          {elsewhere.map((link) => (
            <li key={link.label}>
              <ContactLink {...link} />
            </li>
          ))}
        </ul>
      </nav>
    </Drawing>
  );
}

function Page({ label, to, index }: (typeof pages)[number] & { index: number }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const here = useRouterState({ select: ({ location }) => `${location.pathname}/`.startsWith(`${to}/`) });
  useStone(ref, { tone: TONES[index], seed: index + 1, from: 0.12 * (3 - index) }, here);
  return (
    <li className="h-28" style={{ width: WIDE[index] }}>
      <Link
        ref={ref}
        to={to}
        className="ring-focus flex h-full items-center whitespace-nowrap pl-[18px] text-[22px] font-bold max-[359px]:pl-3 max-[359px]:text-[19.5px]"
      >
        {label}
      </Link>
    </li>
  );
}
