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

test("Codex merges profiles without routing new models through Luna-only accounts", async () => {
  const { codexDirectory } = require("./models.cjs");
  const luna = "gpt-6-luna",
    models = [
      "gpt-6.3-astra",
      "gpt-6.2-sol",
      "gpt-6.2-astra",
      "gpt-6.1-terra",
      "gpt-6.1-sol",
      luna,
    ];
  const group = await codexDirectory(
    ["one", "two", "expired"],
    async (_, id) => {
      if (id === "expired") throw Error("offline");
      return {
        status: "Connected",
        source: "Live",
        models: id ? models : [luna],
      };
    },
  );
  assert.deepEqual(group.models, models);
  assert.deepEqual(group.routes[luna], ["", "one", "two"]);
  for (const model of models.slice(0, -1))
    assert.deepEqual(group.routes[model], ["one", "two"]);
});
test("an unavailable Codex profile never redirects to the default account", () => {
  assert.throws(
    () => accounts.environment("../another-home"),
    /profile unavailable/,
  );
});

const { codexQuota, googleQuota, usage } = require("./usage.cjs");
test("Codex reports remaining quota and discards private account metadata", () => {
  assert.deepEqual(
    codexQuota({
      accountId: "private",
      rateLimits: {
        planType: "team",
        primary: { usedPercent: 97, windowDurationMins: 300, resetsAt: 123 },
        secondary: { usedPercent: 0, windowDurationMins: 10080 },
      },
    }),
    {
      plan: "team",
      windows: [
        { label: "5h", remaining: 3, reset: 123000 },
        { label: "Week", remaining: 100, reset: null },
      ],
    },
  );
  assert.deepEqual(codexQuota({}).windows, []);
});
test("Antigravity converts quota fractions and skips absent data", () => {
  assert.deepEqual(
    googleQuota({
      command: {
        data: {
          groups: [
            {
              buckets: [
                { window: "weekly", remaining_fraction: 0.65 },
                { window: "five_hour" },
              ],
            },
          ],
        },
      },
    }).windows,
    [{ label: "Week", remaining: 65, reset: null }],
  );
});
test("quota failures stay isolated per account and refresh can retry", async () => {
  let calls = 0;
  const read = usage(async (name, id) => {
    calls++;
    if (id === "expired") throw Error();
    return { plan: id, windows: [] };
  });
  const rows = await Promise.all(
    ["one", "one", "two", "expired"].map((id) => read("codex", id)),
  );
  assert.equal(rows[3], null);
  assert.equal(rows[2].plan, "two");
  assert.equal(calls, 3);
  await read("codex", "one", true);
  assert.equal(calls, 4);
  await assert.rejects(read("local"));
});
test("saved profile labels handle duplicates and missing metadata without exposing IDs", (t) => {
  const fs = require("node:fs");
  const path = require("node:path");
  const { profileNames } = require("./profiles.cjs");
  const dir = fs.mkdtempSync(
    path.join(require("node:os").tmpdir(), "studio-labels-"),
  );
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const root = path.join(dir, "multi-codex");
  const ids = [1, 2, 3].map((n) => n + "0000000-0000-0000-0000-000000000000");
  for (const id of ids)
    fs.mkdirSync(path.join(root, "profiles", id, "codex-home"), {
      recursive: true,
    });
  fs.writeFileSync(
    path.join(root, "profiles.json"),
    JSON.stringify(ids.slice(0, 2).map((id) => ({ id, name: " Sam " }))),
  );
  assert.deepEqual(Object.values(profileNames(dir)), [
    "Sam",
    "Sam (2)",
    "Account 3",
  ]);
});
