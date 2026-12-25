//
//  iamngoni.dev
//  Name.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Whose site this is. It leads home. */
import { Link } from "@tanstack/react-router";
import { role, siteName } from "~/lib/site";

export function Name() {
  return (
    <Link to="/" className="ring-focus relative leading-[1.35]">
      <span className="block text-[18px] font-bold">{siteName}</span>
      <span className="block text-[15px] text-soft">{role}</span>
    </Link>
  );
}
