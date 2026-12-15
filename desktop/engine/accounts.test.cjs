const { test } = require("node:test");
const assert = require("node:assert/strict");
const accounts = require("./accounts.cjs");
const { run } = require("./index.cjs");
const { parseGemini, directory } = require("./models.cjs");
test("account routing reuses review policies without an API request", async (t) => {
  t.mock.method(global, "fetch", () => {
    throw Error("unexpected API fallback");
  });
  const turn = t.mock.method(accounts, "accountTurn", async () => ({
    reply: "Done",
    edits: [{ path: "a.js", content: "const n=3" }],
    commands: ["npm test"],
  }));
  for (const provider of ["claude", "codex", "gemini"]) {
    const input = {
      provider,
      via: "account",
      mode: "learn",
      role: "builder",
      prompt: "Show me",
      files: [],
    };
    const lesson = await run(input);
    assert.deepEqual(lesson.edits, []);
    assert.deepEqual(lesson.commands, []);
    assert.equal((await run({ ...input, mode: "build" })).edits.length, 1);
  }
  assert.equal(turn.mock.callCount(), 6);
});
test("login subprocesses do not inherit hosted credentials or model flags", () => {
  const args = accounts.argsFor("claude", "sonnet");
  assert.equal(args[args.indexOf("--tools") + 1], "");
  assert.ok(accounts.argsFor("codex", "").includes("read-only"));
  for (const name of ["codex", "claude", "gemini"])
    assert.throws(() => accounts.argsFor(name, "--other"));
  const env = accounts.environment();
  for (const key of [
    "GROQ_API_KEY",
    "ANTHROPIC_API_KEY",
    "CODEX_HOME",
    "OPENAI_API_KEY",
    "GEMINI_API_KEY",
  ])
    assert.equal(env[key], undefined);
});
test("Antigravity listing keeps distinct Gemini variants and drops diagnostics", () => {
  assert.deepEqual(
    parseGemini(
      "Fetching models...\ngemini-high\tHigh\ngemini-low\tLow\ngemini-low\tLow\n",
    ),
    ["gemini-high", "gemini-low"],
  );
});
test("model directory coalesces refreshes and filters non-chat endpoints", async (t) => {
  const mock = t.mock.method(global, "fetch", async () => ({
    ok: true,
    json: async () => ({ data: [{ id: "chat" }, { id: "whisper-large" }] }),
  }));
  const list = directory({
    settings: () => ({ keys: { groq: true }, models: {} }),
    key: () => "test",
  });
  const [result] = await Promise.all([list("groq"), list("groq")]);
  assert.equal(mock.mock.callCount(), 1);
  assert.deepEqual(result[0].models, ["chat"]);
  await list("groq", true);
  assert.equal(mock.mock.callCount(), 2);
});
