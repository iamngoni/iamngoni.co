//
//  iamngoni.dev
//  Links.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** What can be done with a project, in one row: the button first, then the links. */
import type { ReactNode } from "react";

interface LinksProps {
  /** Buttons that come before the links. Without them, the first link becomes the button. */
  children?: ReactNode;
  links: readonly { label: string; href: string }[];
  className?: string;
}

export function Links({ children, links, className = "" }: LinksProps) {
  const [first, ...others] = links;
  if (!children && !first) return null;
  return (
    <div className={`flex flex-wrap items-center gap-x-7 gap-y-4 self-start lg:gap-x-[34px] ${className}`}>
      {children ?? (
        <a href={first.href} className="button ring-focus max-sm:min-w-[142px]">
          {first.label}
        </a>
      )}
      {(children ? links : others).map(({ label, href }) => (
        <a key={label} href={href} className="link reach ring-focus mt-1.5">
          {label}
        </a>
      ))}
    </div>
  );
}
