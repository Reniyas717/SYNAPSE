import { test } from "node:test";
import assert from "node:assert/strict";
import { summaries, parseMetrics, serialize, mergeMetrics } from "./metrics";

const attempt = {
  id: "1254178f-0b37-4229-a841-69e6b42ee6d9",
  mode: "learn" as const,
  edits: 4,
  started: 1000,
  ended: 61000,
  concepts: ["privateTopic", "privateTopic"],
  path: "secret.js",
  prompt: "confidential",
};

test("summaries only carry the approved fields", () => {
  const [row] = summaries([attempt]);
  assert.deepEqual(row, {
    id: attempt.id,
    day: "1970-01-01",
    mode: "learn",
    seconds: 60,
    edits: 4,
    topics: 1,
    score: null,
  });
  const leaked = { ...row, prompt: attempt.prompt };
  assert.deepEqual(parseMetrics(serialize([leaked])), [row]);
  assert.ok(!serialize([leaked]).includes("confidential"));
});

test("reimport updates the same attempt exactly once", () => {
  const [row] = summaries([attempt]);
  const improved = { ...row, score: 88 };
  assert.deepEqual(mergeMetrics([improved], [row]), [improved]);
  assert.deepEqual(parseMetrics(serialize([row, row])), [row]);
});

test("malformed IDs, impossible dates, bad scores and oversized imports fail", () => {
  const json = serialize(summaries([attempt]));
  for (const invalid of [
    json.replace(attempt.id, "fileName"),
    json.replace("1970-01-01", "2026-02-30"),
    json.replace("null", "101"),
    json.replace("learn", "unknown"),
    json.repeat(5000),
  ])
    assert.throws(() => parseMetrics(invalid));
});
