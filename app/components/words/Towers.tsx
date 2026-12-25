//
//  iamngoni.dev
//  Towers.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** All posts side by side, on one ground for every row of them. On a phone each has its own. */
import { Link } from "@tanstack/react-router";
import type { PostCard } from "~/lib/blog";
import { shortDate } from "~/lib/dates";
import type { Place } from "~/pencil/stage";
import { Art } from "../pencil/Drawing";
import { PostTower } from "./PostTower";

/** A minute of reading is this high, unless the longest post would get higher than there is room. */
const MINUTE = { big: 31, small: 15 };
const HIGHEST = { big: 420, small: 240 };

/** What a row stands on. It reaches a little further than the row itself. */
const field = ({ width, height }: Place) => ({ y: height, grass: 3.5, past: 8, from: width * 0.02, to: width * 0.98 });
const patch = ({ height }: Place) => ({ y: height, past: 3 });

export function Towers({ posts }: { posts: readonly PostCard[] }) {
  const longest = Math.max(...posts.map(({ minutes }) => minutes));
  const big = Math.min(MINUTE.big, HIGHEST.big / longest);
  const small = Math.min(MINUTE.small, HIGHEST.small / longest);
  return (
    <ul className="mt-14 space-y-[62px] pb-4 lg:mt-[calc(98*var(--u))] lg:grid lg:grid-cols-2 lg:gap-y-16 lg:space-y-0 xl:grid-cols-4">
      {posts.map((post, i) => (
        <li
          key={post.slug}
          className="relative grid grid-cols-[calc(118*var(--p))_minmax(0,1fr)] items-end lg:row-span-2 lg:grid-cols-none lg:[grid-template-rows:subgrid] lg:gap-y-0"
        >
          {/* The ground of the whole row belongs to its first post: two in a row, or four */}
          <Art
            className={`absolute bottom-0 left-[calc(-76*var(--u))] row-start-1 row-end-2 h-5 w-[calc(200%+152*var(--u))] max-lg:hidden xl:w-[calc(400%+152*var(--u))] ${i % 2 ? "max-xl:hidden" : ""} ${i % 4 ? "xl:hidden" : ""}`}
            pieces={[{ part: "ground", options: field, lasts: 1.6, seed: 141 + i }]}
          />
          <div className="relative self-end lg:static lg:self-end">
            <Art
              className="absolute -left-3 bottom-0 h-4 w-[calc(116*var(--p))] lg:hidden"
              pieces={[{ part: "ground", options: patch, lasts: 0.6, seed: i + 1 }]}
            />
            <PostTower
              post={post}
              className="h-[calc((var(--small)+4)*var(--p))] w-[calc(118*var(--p))] lg:h-[calc(var(--big)*1px)] lg:w-[184px] xl:h-[calc(var(--big)*var(--u))] xl:w-[calc(184*var(--u))]"
              big={{ wide: 184, x: 92, base: 82, high: post.minutes * big, ink: 1.16 }}
              small={{ wide: 118, x: 46, base: 39, high: post.minutes * small, ink: 1.12, fine: 1.9 }}
              from={0.12 * i}
            />
          </div>
          <div className="lg:self-start lg:pr-7 lg:pt-[34px]">
            <h2 className="max-w-[262px] text-[20px] font-bold leading-[1.3] [text-wrap:balance] lg:text-[21px]">
              <Link to="/blog/$slug" params={{ slug: post.slug }} className="opens ring-focus relative">
                {post.title}
              </Link>
            </h2>
            <p className="mt-1.5 text-[15px] text-soft lg:mt-2 lg:text-[15.5px]">
              {shortDate(post.date)}, {post.minutes} minutes
            </p>
            <p className="mt-2 max-w-[300px] text-[16px] leading-[1.45] lg:mt-3 lg:max-w-[258px] lg:text-[16.5px] lg:leading-[1.5]">
              {post.intro}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
