//
//  iamngoni.dev
//  Contact.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Where to write to, and where else to look. The last thing on every page. */
import { elsewhere, mail } from "~/lib/site";

export function ContactLink({ label, href }: { label: string; href: string }) {
  return (
    <a href={href} className="link reach ring-focus" rel="me">
      {label}
    </a>
  );
}

export function Contact({ className = "" }: { className?: string }) {
  return (
    <address className={`flex flex-wrap gap-x-14 gap-y-[18px] px-edge not-italic ${className}`}>
      <a href={`mailto:${mail}`} className="link reach ring-focus max-[359px]:text-[16.5px] max-[339px]:text-[15.5px]">
        {mail}
      </a>
      <ul className="flex flex-wrap gap-x-9 gap-y-4">
        {elsewhere.map((link) => (
          <li key={link.label}>
            <ContactLink {...link} />
          </li>
        ))}
      </ul>
    </address>
  );
}
