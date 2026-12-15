"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { run } = require("./index.cjs");
const { selection, inspect } = require("./context.cjs");
const { proposal } = require("./proposals.cjs");
const { policy } = require("./policy.cjs");

const base = {
  provider: "local",
  role: "builder",
  mode: "build",
  prompt: "Remove trailing spaces",
  files: [
    {
      path: "src/app.js",
      content: "function add(a,b) {  \r\n  return a+b; \r\n}\r\n",
    },
  ],
};

test("local edit review preserves CRLF and the input snapshot", async () => {
  const result = await run(base);
  assert.deepEqual(result.edits, [
    {
      path: "src/app.js",
      content: "function add(a,b) {\r\n  return a+b;\r\n}\r\n",
    },
  ]);
  assert.match(base.files[0].content, /  \r\n/);
  assert.deepEqual((await run({ ...base, prompt: "Explain add" })).edits, []);
});

test("local viva asks a source-specific question without inventing a score", async () => {
  const result = await run({ ...base, role: "examiner" });
  assert.match(result.reply, /src\/app\.js:1/);
  assert.equal(result.score, undefined);
  assert.deepEqual(result.concepts, ["Function contracts"]);
  assert.deepEqual(result.edits, []);
});

test("protected selections and unsafe edit paths fail before review", async () => {
  for (const path of [
    "C:\\Users\\x",
    "src/../index.js",
    ".git/config",
    ".env",
    "app/.env.local",
    ".npmrc",
    "id_rsa",
    "/tmp/log",
  ]) {
    await assert.rejects(
      run({ ...base, files: [{ path, content: "secret" }] }),
    );
    assert.throws(() =>
      proposal(
        { reply: "ok", edits: [{ path, content: "new" }] },
        new Map(),
        policy("builder", "build", []),
      ),
    );
  }
});

test("tools can only read or search exact selected snapshots", () => {
  const files = selection(base.files);
  assert.equal(
    inspect(files, { tool: "read", path: "src/app.js", offset: 3 }).content,
    base.files[0].content.slice(3),
  );
  assert.equal(
    inspect(files, { tool: "search", query: "return" }).matches[0].line,
    2,
  );
  assert.ok(inspect(files, { tool: "read", path: "other.js" }).error);
  assert.ok(inspect(files, { tool: "exec" }).error);
});

test("learn mode prevents commands, scores and file changes regardless of provider output", async () => {
  const attempt = {
    reply: "hi",
    commands: ["npm test"],
    edits: base.files,
    score: 100,
  };
  assert.deepEqual(
    proposal(attempt, new Map(), policy("builder", "learn", [])),
    { reply: "hi", commands: [], edits: [], concepts: [] },
  );
  assert.deepEqual((await run({ ...base, mode: "learn" })).edits, []);
});

test("viva can only return a score after a prior question", () => {
  const data = { reply: "Feedback", score: 75 };
  const score = (history) =>
    proposal(data, new Map(), policy("examiner", "research", history)).score;
  assert.equal(score([]), undefined);
  assert.equal(
    score([{ role: "assistant", content: "What is the invariant?" }]),
    75,
  );
});

test("stopped agent exits before reading or sending a request", async () => {
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(run({ ...base, signal: controller.signal }), {
    name: "AbortError",
  });
});
