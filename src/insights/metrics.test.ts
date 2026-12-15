import test from "node:test";
import assert from "node:assert/strict";
import type { Session } from "./types";
import { retention } from "./retention";
import { practiceStreak } from "./calendar";
import { metrics, compare } from "./metrics";
import { sessionCsv } from "./export";

function run(days: number, overrides: Partial<Session> = {}): Session {
  const started = days * 86400000;
  return {
    id: String(days),
    challengeId: "binary",
    title: "Binary search",
    concept: "Search",
    started,
    ended: started + 1000,
    mode: "control",
    hints: 0,
    passed: true,
    frames: [],
    ...overrides,
  };
}

test("streak counts a day once and gives today a grace period", () => {
  const date = (n: number) => new Date(2026, 2, n, 12).getTime();
  const dates = [4, 6, 6, 7].map(date);
  assert.equal(practiceStreak(dates, date(8)), 2);
  assert.equal(practiceStreak(dates, date(9)), 0);
});

test("missing scores and missing comparison groups are not zeros", () => {
  assert.equal(metrics([]).rate, null);
  assert.equal(metrics([run(0), run(2, { score: 0 })]).viva, 0);
  assert.equal(compare([run(2)]).gap, null);
  assert.equal(
    compare([run(0), run(1, { mode: "adaptive", passed: false })]).gap,
    -100,
  );
});

test("retention excludes early and assisted runs and accepts retries", () => {
  const history = [
    run(0),
    run(1),
    run(2, { mode: "adaptive" }),
    run(3, { passed: false }),
    run(4),
  ];
  const study = retention([...history].reverse());
  assert.equal(study.step, 1);
  assert.equal(study.attempts.length, 2);
  assert.equal(retention([...history, run(6), run(8)]).step, 3);
  assert.equal(retention([...history, run(6), run(8)]).due, null);
});

test("late passes cannot skip the next interval", () => {
  assert.equal(retention([run(0), run(10), run(10.25)]).step, 1);
});

test("CSV labels demo rows, escapes formula prefixes and excludes code", () => {
  const csv = sessionCsv(
    [run(0, { title: '=x,"a"', frames: [{ time: 0, code: "private" }] })],
    true,
  );
  assert.ok(csv.includes('"demo"'));
  assert.ok(csv.includes("'=x," + '""a""'));
  assert.ok(!csv.includes("private"));
});
