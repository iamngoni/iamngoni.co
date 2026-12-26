//
//  iamngoni.dev
//  grown.test.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The baobab with a branch for every project, and the mbira with a key for everything the jobs were done with. */
import assert from "node:assert/strict";
import test from "node:test";
import { chosenBy, grove, plan } from "../app/lib/baobab";
import { jobs, monthsOf } from "../app/lib/jobs";
import { keyAt, keyOn, NARROW, pitchOf, SCALE, WIDE } from "../app/lib/mbira";
import { strike } from "../app/lib/note";
import { inFilter, projects, type Filter } from "../app/lib/projects";
import { skillsOf, usedIn } from "../app/lib/skills";
import { branchAt, branchesOf, growTree, trunkAt, TREE } from "../app/pencil/tree";
import { fc } from "./pinned";

const real = (min: number, max: number) => fc.double({ min, max, noNaN: true });
const sum = (numbers: readonly number[]) => numbers.reduce((all, n) => all + n, 0);

// ---------------------------------------------------------------- the baobab

test("every project has one branch, and the oldest ones grow first", () => {
  assert.deepEqual(new Set(grove), new Set(projects));
  assert.equal(grove.length, projects.length);
  assert.equal(sum(plan.counts), projects.length);
  assert.deepEqual([...plan.turns].sort((a, b) => a - b), projects.map((_, i) => i));
  const inOrder = [...grove].sort((a, b) => plan.turns[grove.indexOf(a)] - plan.turns[grove.indexOf(b)]);
  inOrder.forEach(({ course }, i) => assert.ok(i === 0 || course >= inOrder[i - 1].course));
  assert.deepEqual(plan.fruits.map((i) => grove[i]), grove.filter(({ featured }) => featured));
});

test("a filter points out its projects and no others", () => {
  assert.deepEqual(chosenBy("all"), []);
  for (const filter of new Set<Filter>(projects.map(({ type }) => type))) {
    const chosen = chosenBy(filter);
    grove.forEach((project, i) => assert.equal(chosen.includes(i), inFilter(project, filter), `${project.id} and ${filter}`));
  }
});

test("a tree has as many branches as it is asked for, all above the ground and on its paper, and is always the same", async () => {
  const counts = fc.array(fc.integer({ min: 1, max: 16 }), { minLength: 1, maxLength: 9 });
  await fc.assert(
    fc.property(counts, (own) => {
      const limbs = growTree(own);
      assert.deepEqual(limbs.map(({ branches }) => branches.length), own);
      assert.equal(growTree([...own]), limbs, "it is grown only once");
      for (const { path, tip, thick, thin, twigs } of branchesOf(own)) {
        assert.ok(path.length >= 12 && path.every(Number.isFinite) && thick > thin && twigs.length > 4);
        assert.ok(tip[0] > -20 && tip[0] < TREE.width + 20 && tip[1] > 40 && tip[1] < TREE.ground, `a branch ends at ${tip}`);
        assert.ok(Math.hypot(path.at(-2)! - tip[0], path.at(-1)! - tip[1]) < 0.01, "a branch does not get to its end");
      }
    }),
    { numRuns: 60 },
  );
});

test("whoever points at the end of a branch means that branch, and nobody means one from far away", async () => {
  const branches = branchesOf(plan.counts);
  branches.forEach(({ tip }, i) => assert.equal(branchAt(plan.counts, tip[0], tip[1], 26), i, grove[i].id));
  await fc.assert(
    fc.property(real(0, TREE.width), real(30, 420), real(1, 60), (x, y, reach) => {
      const found = branchAt(plan.counts, x, y, reach);
      if (found === undefined) return;
      const { tip, path } = branches[found];
      const far = Math.min(Math.hypot(tip[0] - x, tip[1] - y), ...path.flatMap((v, k) => (k % 2 ? [] : [Math.hypot(v - x, path[k + 1] - y)])));
      assert.ok(far < reach);
    }),
  );
});

test("the trunk gets narrower all the way up", async () => {
  await fc.assert(
    fc.property(real(0, 1), real(0, 1), (a, b) => {
      const [low, high] = [trunkAt(Math.min(a, b)), trunkAt(Math.max(a, b))];
      assert.ok(low >= high && high >= 66 && low <= 136);
    }),
  );
});

// ---------------------------------------------------------------- the mbira

const TODAY = "2026-12-26";
const boards = { WIDE, NARROW };

test("the mbira has a key for every skill, and both of its drawings have all of them", () => {
  assert.equal(SCALE.length, skillsOf(TODAY).length);
  for (const board of Object.values(boards)) assert.deepEqual(board.keys.map(({ id }) => id).sort(), [...SCALE].sort());
});

test("its tuning is nyamaropa: seven notes in an octave, and no two keys sound the same but one", () => {
  const steps = SCALE.map((id) => Math.round(12 * Math.log2(pitchOf(id) / 98)));
  steps.forEach((step, i) => assert.ok(i === 0 || step >= steps[i - 1]));
  assert.ok(steps.every((step) => [0, 2, 4, 5, 7, 9, 10].includes(step % 12)));
  // L6 and R2 are the same note, on both sides of the middle
  assert.equal(new Set(steps).size, SCALE.length - 1);
  assert.equal(pitchOf("L6"), pitchOf("R2"));
  assert.equal(pitchOf("R9"), 8 * pitchOf("B1"));
});

for (const [name, board] of Object.entries(boards)) {
  test(`a thumb on a key of the ${name.toLowerCase()} mbira plays it, and one beside all of them plays nothing`, async () => {
    for (const { id, tip, begin, wide } of board.keys) {
      const long = Math.hypot(tip[0] - begin[0], tip[1] - begin[1]);
      const back = wide / long;
      const [x, y] = [tip[0] - (tip[0] - begin[0]) * back, tip[1] - (tip[1] - begin[1]) * back];
      assert.equal(keyAt(board, x, y), id);
      assert.equal(keyOn(board, id).id, id);
    }
    await fc.assert(
      fc.property(fc.constantFrom(...board.keys), real(-0.2, 1.3), real(-70, 70), real(0, 40), (key, along, aside, reach) => {
        const x = key.begin[0] + along * (key.tip[0] - key.begin[0]) + aside;
        const y = key.begin[1] + along * (key.tip[1] - key.begin[1]);
        const [exact, near] = [keyAt(board, x, y), keyAt(board, x, y, reach)];
        if (exact) assert.equal(near, exact, "reach takes a key away that was touched");
        if (!near) return;
        const awayFrom = (key: string) => {
          const { begin, tip, wide } = keyOn(board, key);
          const [dx, dy] = [tip[0] - begin[0], tip[1] - begin[1]];
          const share = Math.max(0, Math.min(1, ((x - begin[0]) * dx + (y - begin[1]) * dy) / (dx * dx + dy * dy)));
          return Math.hypot(x - begin[0] - share * dx, y - begin[1] - share * dy) - wide / 2;
        };
        if (exact) assert.ok(awayFrom(exact) <= 1e-6, `${exact} plays although nobody touches it`);
        // Its end is round, which may be a little nearer than half a width
        else assert.ok(awayFrom(near) <= reach + 1e-6, `${near} is too far away`);
      }),
    );
  });
}

test("the deepest key is what most jobs were done with, and every key says where it was used", () => {
  const skills = skillsOf(TODAY);
  skills.forEach((skill, i) => {
    assert.ok(skill.jobs.length > 0, `nothing was done with ${skill.name}`);
    assert.ok(i === 0 || skill.jobs.length <= skills[i - 1].jobs.length);
    // Two jobs at the same time count once
    const months = skill.jobs.map((at) => monthsOf(jobs[at], TODAY));
    assert.ok(skill.months <= sum(months) && skill.months >= Math.max(...months));
    const told = usedIn(skill);
    if (skill.jobs.length < 3) for (const at of skill.jobs) assert.ok(told.includes(jobs[at].name), told);
    else assert.match(told, /^\w+ jobs, /);
  });
  const used = (name: string) => new Set(skills.find((skill) => skill.name === name)!.jobs);
  // Nobody uses a framework without its language
  for (const [part, whole] of [["Flutter", "Dart"], ["React", "JavaScript"], ["Django", "Python"], ["Laravel", "PHP"]]) {
    for (const at of used(part)) assert.ok(used(whole).has(at), `${jobs[at].name} used ${part} without ${whole}`);
  }
});

test("a key that is struck sounds as high as it is tuned, never too loud, and is silent in the end", async () => {
  const rate = 24_000;
  await fc.assert(
    fc.property(fc.constantFrom(...SCALE), (id) => {
      const pitch = pitchOf(id);
      const sound = strike(pitch, rate);
      let most = 0;
      for (const v of sound) most = Math.max(most, Math.abs(v));
      assert.ok(Math.abs(most - 0.8) < 1e-3, `it is ${most} loud`);
      assert.ok(Math.abs(sound[0]) < 0.02 && Math.abs(sound.at(-1)!) < 0.002, "it clicks");
      // How much of it swings at a pitch, after the overtones are gone
      const [from, n] = [Math.round(0.35 * rate), Math.round(0.3 * rate)];
      const at = (hertz: number) => {
        let [a, b] = [0, 0];
        for (let i = 0; i < n; i++) {
          const turn = (2 * Math.PI * hertz * i) / rate;
          a += sound[from + i] * Math.cos(turn);
          b += sound[from + i] * Math.sin(turn);
        }
        return Math.hypot(a, b);
      };
      const own = at(pitch);
      for (const other of [pitch * 0.94, pitch * 1.06, pitch * 1.5, pitch * 2.7]) assert.ok(own > 3 * at(other), `${id} sounds like ${other} as well`);
    }),
    { numRuns: 40 },
  );
});
