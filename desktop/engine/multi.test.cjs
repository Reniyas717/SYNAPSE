const { test } = require("node:test");
const assert = require("node:assert/strict");
const { run } = require("./index.cjs");
const samples = {
  codex: {
    host: "api.openai.com",
    header: "Authorization",
    wrap: (text) => ({
      output: [{ content: [{ type: "output_text", text }] }],
    }),
  },
  claude: {
    host: "api.anthropic.com",
    header: "x-api-key",
    wrap: (text) => ({ content: [{ type: "text", text }] }),
  },
  gemini: {
    host: "generativelanguage.googleapis.com",
    header: "x-goog-api-key",
    wrap: (text) => ({
      candidates: [{ finishReason: "STOP", content: { parts: [{ text }] } }],
    }),
  },
};
const base = {
  mode: "build",
  role: "builder",
  history: [],
  files: [{ path: "a.js", content: "let x=5" }],
  prompt: "change x to 7",
};
test("parallel providers inspect context and return only reviewable edits", async (t) => {
  const calls = new Map();
  t.mock.method(global, "fetch", async (url, init) => {
    const [id, adapter] = Object.entries(samples).find(
      ([, v]) => v.host === new URL(url).hostname,
    );
    assert.equal(
      init.headers[adapter.header],
      (id === "codex" ? "Bearer " : "") + "key-" + id,
    );
    assert.equal(init.redirect, "error");
    assert(!init.body.includes("key-" + id));
    const n = calls.get(id) || 0;
    calls.set(id, n + 1);
    const action = n
      ? { reply: id, edits: [{ path: "a.js", content: "let x=7" }] }
      : { tool: "read", path: "a.js", offset: 0 };
    return { ok: true, json: async () => adapter.wrap(JSON.stringify(action)) };
  });
  await Promise.all(
    Object.keys(samples).map(async (provider) => {
      const data = await run({ ...base, provider, apiKey: "key-" + provider });
      assert.equal(data.reply, provider);
      assert.equal(data.edits[0].content, "let x=7");
      assert.equal(calls.get(provider), 2);
    }),
  );
});
test("missing API access and invalid providers never fall back to another key", async (t) => {
  const network = t.mock.method(global, "fetch", () => {
    throw Error("unexpected network");
  });
  for (const provider of Object.keys(samples))
    await assert.rejects(run({ ...base, provider }), /API key/);
  assert.equal(network.mock.callCount(), 0);
});
test("encrypted provider storage migrates Groq and preserves other defaults when forgetting a key", () => {
  const state = new Map([
    ["settings", { provider: "groq", model: "legacy-model" }],
    ["secret", Buffer.from("legacy").toString("base64")],
  ]);
  const store = require("../providers.cjs")(
    { get: (k, d) => state.get(k) ?? d, set: (k, v) => state.set(k, v) },
    {
      isEncryptionAvailable: () => true,
      encryptString: (x) => Buffer.from(x),
      decryptString: (b) => b.toString(),
    },
  );
  for (const p of Object.keys(samples))
    store.configure({
      provider: p,
      model: p + "-model",
      apiKey: "fixture-" + p,
    });
  assert.equal(store.key("groq"), "legacy");
  assert.equal(store.settings().models.groq, "legacy-model");
  assert(!JSON.stringify(store.settings()).includes("fixture-"));
  store.configure({ provider: "codex", model: "new", forget: true });
  assert.equal(store.key("codex"), process.env.OPENAI_API_KEY);
  assert.equal(store.key("claude"), "fixture-claude");
  assert.equal(store.key("gemini"), "fixture-gemini");
  assert.throws(() => store.key("other"));
});
test("native runner rejects flags as model IDs and unrecognized tools", () => {
  const native = require("../native.cjs");
  assert.throws(() => native.locate("other"));
  assert.throws(
    () =>
      native
        .manager(() => {})
        .start(".", crypto.randomUUID(), "codex", "--bad", 80, 24),
    /model ID|Install/,
  );
});
