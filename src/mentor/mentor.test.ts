import { test } from "node:test";
import assert from "node:assert/strict";
import { isRequest, type MentorRequest } from "./protocol";
import { messages } from "./prompts";
import { practice } from "./practice";

const sample: MentorRequest = {
  kind: "hint",
  mode: "adaptive",
  task: "Binary search",
  code: "if (lo <= hi) return lo",
  history: [],
  input: "Please help",
};

test("reject invalid scope and oversized submissions", () => {
  assert.ok(isRequest(sample));
  for (const patch of [
    { mode: "control" },
    { kind: "grade" },
    { code: "x".repeat(8001) },
    { input: " " },
    { history: [null] },
    { history: [{ question: "x", reply: 123 }] },
  ])
    assert.equal(isRequest({ ...sample, ...patch }), false);
});

test("put code only in the user message and vary hints by mode", () => {
  const [system, user] = messages(sample);
  assert.ok(!system.content.includes(sample.code));
  assert.equal(JSON.parse(user.content).code, sample.code);
  assert.match(system.content, /Never output a full solution/);
  assert.match(
    messages({ ...sample, mode: "unrestricted" })[0].content,
    /working code/,
  );
});

test("progress through three oral questions before grading", () => {
  const request: MentorRequest = { ...sample, kind: "viva", history: [] };
  for (let i = 0; i < 3; i++) {
    assert.ok(isRequest(request));
    assert.match(messages(request)[0].content, /Ask one short question/);
    const reply = practice(request);
    assert.match(reply, /\?/);
    request.history.push({ question: request.input, reply });
  }
  assert.match(messages(request)[0].content, /Evaluate/);
  assert.match(practice(request), /ungraded/);
  request.history.push(request.history[0]);
  assert.equal(isRequest(request), false);
});

test("local hints become specific to binary search and code", () => {
  assert.match(practice(sample), /sorted list/);
  const turn = { question: "help", reply: "trace" };
  assert.match(
    practice({ ...sample, history: [turn, turn] }),
    /missing target/,
  );
  assert.match(
    practice({ ...sample, task: "Sort", history: [turn] }),
    /lo <= hi/,
  );
});
