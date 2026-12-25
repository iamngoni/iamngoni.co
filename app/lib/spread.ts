//
//  iamngoni.dev
//  spread.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Finds places for labels beside a drawing, so that none covers another and each stays near its own. */

/**
 * `wanted` are the middles of the labels in rising order, `sizes` how high they are. The answer keeps at
 * least `gap` between two of them, stays between `from` and `to` when there is room enough, and moves
 * all of them as little as possible.
 */
export function spread(
  wanted: readonly number[],
  sizes: readonly number[],
  gap: number,
  from: number,
  to: number,
): number[] {
  if (!wanted.length) return [];
  // How far each one stands from the first when all of them touch
  const offsets = [0];
  for (let i = 1; i < wanted.length; i++) {
    offsets.push(offsets[i - 1] + (sizes[i - 1] + sizes[i]) / 2 + gap);
  }
  // Those that would cover each other move as one, to the middle of what they want
  const groups: { sum: number; count: number }[] = [];
  const middle = ({ sum, count }: { sum: number; count: number }) => sum / count;
  wanted.forEach((want, i) => {
    let group = { sum: want - offsets[i], count: 1 };
    while (groups.length && middle(groups[groups.length - 1]) >= middle(group)) {
      const { sum, count } = groups.pop()!;
      group = { sum: group.sum + sum, count: group.count + count };
    }
    groups.push(group);
  });
  const last = wanted.length - 1;
  const lowest = from + sizes[0] / 2;
  const highest = Math.max(lowest, to - sizes[last] / 2 - offsets[last]);
  return groups
    .flatMap((group) => Array<number>(group.count).fill(Math.min(highest, Math.max(lowest, middle(group)))))
    .map((place, i) => place + offsets[i]);
}
