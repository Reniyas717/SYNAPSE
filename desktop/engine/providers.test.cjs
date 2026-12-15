"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { run } = require("./index.cjs");
const base = {
  role: "builder",
  mode: "research",
  prompt: "add a helper",
  files: [{ path: "index.js", content: "function greet(){}" }],
  provider: "groq",
  apiKey: "unit-test",
};
const groqReply = (data) => ({
  ok: true,
  json: async () => ({
    choices: [{ message: { content: JSON.stringify(data) } }],
  }),
});

test("Groq gets only the requested context and tool observations before a reviewable draft", async (t) => {
  const events = [];
  let step = 0;
  t.mock.method(global, "fetch", async (url, init) => {
    assert.equal(url, "https://api.groq.com/openai/v1/chat/completions");
    assert.equal(init.headers.Authorization, "Bearer unit-test");
    assert.equal(init.redirect, "error");
    assert.ok(!init.body.includes("unit-test"));
    const last = JSON.parse(JSON.parse(init.body).messages.at(-1).content);
    if (!step++) {
      assert.equal(last.files[0].path, "index.js");
      return groqReply({ tool: "search", query: "greet" });
    }
    assert.equal(last.observation.matches[0].line, 1);
    return groqReply({
      reply: "Review this helper",
      edits: [{ path: "helper.js", content: "export const one = 1;" }],
      commands: ["npm test", "foo\nbar"],
    });
  });
  const draft = await run(base, (message) => events.push(message));
  assert.equal(draft.edits[0].path, "helper.js");
  assert.deepEqual(draft.commands, ["npm test"]);
  assert.ok(events.includes("Searched selected text"));
});

test("Ollama stays on loopback with no credentials and no redirects", async (t) => {
  t.mock.method(global, "fetch", async (url, init) => {
    assert.equal(url, "http://127.0.0.1:11434/api/chat");
    assert.equal(init.headers.Authorization, undefined);
    assert.equal(init.redirect, "error");
    assert.ok(!init.body.includes("unit-test"));
    return {
      ok: true,
      json: async () => ({ message: { content: '{"reply":"offline"}' } }),
    };
  });
  const draft = await run({ ...base, provider: "ollama" });
  assert.equal(draft.reply, "offline");
});

test("repeated model inspection is bounded even for unknown tools", async (t) => {
  const fetch = t.mock.method(global, "fetch", async () =>
    groqReply({ tool: "shell", command: "example" }),
  );
  await assert.rejects(run(base), /inspection limit/);
  assert.equal(fetch.mock.callCount(), 4);
});

test("quota and incomplete provider responses never become executable suggestions", async (t) => {
  const mock = t.mock.method(global, "fetch", async () => ({
    ok: false,
    status: 429,
  }));
  await assert.rejects(run(base), /Rate limit/);
  mock.mock.mockImplementation(async () => ({
    ok: true,
    json: async () => ({ choices: [{ finish_reason: "length" }] }),
  }));
  await assert.rejects(run(base), /cut short/);
});

test("provider timeouts are surfaced without revealing credentials", async (t) => {
  t.mock.method(AbortSignal, "timeout", () => AbortSignal.abort());
  t.mock.method(global, "fetch", async () => {
    throw Error("unit-test");
  });
  await assert.rejects(run(base), /timed out/);
});
