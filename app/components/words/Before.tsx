//
//  iamngoni.dev
//  Before.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** After a post: the one that was written before it. */
import { Link } from "@tanstack/react-router";
import type { PostCard } from "~/lib/blog";
import { shortDate } from "~/lib/dates";
import type { Place } from "~/pencil/stage";
import { Art, Drawing } from "../pencil/Drawing";
import { PostTower } from "./PostTower";

const ground = ({ height, room }: Place) => ({ y: height, past: room < 900 ? 3 : 6 });

export function Before({ post }: { post: PostCard }) {
  return (
    <Drawing className="px-edge pt-[96px] lg:pt-[calc(120*var(--u))]" aria-label="Before this one">
      <div className="grid grid-cols-[calc(126*var(--p))_minmax(0,1fr)] items-center lg:grid-cols-[184px_minmax(0,1fr)]">
        <div className="relative">
          <PostTower
            post={post}
            className="h-[calc(143*var(--p))] w-[calc(100*var(--p))] lg:h-[210px] lg:w-[128px]"
            big={{ wide: 128, x: 64, base: 56, high: 210 }}
            small={{ wide: 100, x: 50, base: 41, high: 143, fine: 1.82 }}
          />
          <Art
            className="absolute -left-3 bottom-0 h-4 w-[calc(124*var(--p))] lg:-left-4 lg:w-[180px]"
            pieces={[{ part: "ground", options: ground, lasts: 0.6, seed: 12 }]}
          />
        </div>
        <div>
          <p className="text-[15.5px] text-soft lg:text-[16px]">Before this one</p>
          <p className="mt-0.5 max-w-[500px] text-[21px] font-bold leading-[1.28] [text-wrap:balance] lg:text-[28px] lg:leading-[1.25]">
            <Link to="/blog/$slug" params={{ slug: post.slug }} className="opens ring-focus relative">
              {post.title}
            </Link>
          </p>
          <p className="mt-2 text-[15px] text-soft lg:mt-4 lg:text-[16px]">
            {shortDate(post.date)}, {post.minutes} minutes
          </p>
        </div>
      </div>
    </Drawing>
  );
}
