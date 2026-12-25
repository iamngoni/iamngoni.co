//
//  iamngoni.dev
//  Body.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The text of a post. When the page came from the server, it stays as it is until its own file is here. */
import { Link } from "@tanstack/react-router";
import { memo, Suspense, use, type ComponentPropsWithoutRef } from "react";
import { bodyOf, loadBody } from "~/lib/bodies";
import { CodeBlock } from "./CodeBlock";

function Anchor({ href = "", children, ...rest }: ComponentPropsWithoutRef<"a">) {
  return href.startsWith("/") ? (
    <Link to={href}>{children}</Link>
  ) : (
    <a href={href} {...rest}>
      {children}
    </a>
  );
}

const COMPONENTS = { a: Anchor, pre: CodeBlock };

function Text({ path }: { path: string }) {
  const Post = bodyOf(path) ?? use(loadBody(path));
  return <Post components={COMPONENTS} />;
}

/** The page around it changes with every fifty words. This must not reach the text before it is ready. */
export const Body = memo(function Body({ path }: { path: string }) {
  return (
    <Suspense>
      <Text path={path} />
    </Suspense>
  );
});
