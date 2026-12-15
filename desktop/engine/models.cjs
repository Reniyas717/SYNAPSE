const { invoke } = require("./accounts.cjs");
const { locate } = require("../native.cjs");
const catalog = require("./catalog.cjs");
const presets = {
  codex: ["gpt-6-luna", "gpt-5.6-luna"],
  claude: ["sonnet", "opus", "haiku"],
  gemini: [
    "gemini-4-hydrogen-high",
    "gemini-4-hydrogen-xhigh",
    "gemini-4-hydrogen-medium",
    "gemini-4-hydrogen-low",
  ],
  groq: ["openai/gpt-oss-120b", "openai/gpt-oss-20b"],
  ollama: [],
  local: [""],
};
function parseGemini(output) {
  return [
    ...new Set([...output.matchAll(/^(gemini-[\w.-]+)\s+/gm)].map((m) => m[1])),
  ];
}
async function codexModels(profile) {
  const send = (method, id, params) =>
    JSON.stringify({ method, id, params }) + "\n";
  let models = [];
  await invoke("codex", ["app-server"], {
    profile,
    input: send("initialize", 1, {
      clientInfo: { name: "synapse_studio", version: "0.4.0" },
    }),
    onLine: ({ id, result }, child) => {
      if (id === 1)
        child.stdin.write(
          send("initialized") + send("model/list", 2, { limit: 100 }),
        );
      if (id === 2) {
        models = (result?.data || []).filter((m) => !m.hidden).map((m) => m.id);
        child.stdin.end();
        child.kill();
      }
    },
  });
  return models;
}
async function account(name, profile) {
  if (!locate(name === "gemini" ? "agy" : name))
    return { status: "Install", models: presets[name] };
  let ready = false,
    models = [];
  if (name === "codex") {
    const { code } = await invoke(name, ["login", "status"], { profile });
    ready = code === 0;
    if (ready) models = await codexModels(profile).catch(() => []);
  } else if (name === "claude") {
    const { out } = await invoke(name, ["auth", "status", "--json"]);
    ready = JSON.parse(out).loggedIn === true;
  } else {
    const { out, code, err } = await invoke("agy", ["models"], {
      timeout: 50000,
    });
    models = parseGemini(out + "\n" + err);
    ready = code === 0 && models.length > 0;
  }
  return {
    status: ready ? "Connected" : "Sign in",
    models: models.length ? models : presets[name],
    source: models.length ? "Live" : "Presets",
  };
}
async function remote(name, key) {
  const auth = { Authorization: "Bearer " + key };
  const [url, headers] = {
    codex: ["https://api.openai.com/v1/models", auth],
    gemini: [
      "https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000",
      { "x-goog-api-key": key },
    ],
    claude: [
      "https://api.anthropic.com/v1/models?limit=100",
      { "x-api-key": key, "anthropic-version": "2023-06-01" },
    ],
    groq: ["https://api.groq.com/openai/v1/models", auth],
    ollama: ["http://127.0.0.1:11434/api/tags", {}],
  }[name];
  const response = await fetch(url, {
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw Error("Model list unavailable");
  const data = await response.json();
  return (data.data || data.models || [])
    .filter(
      (m) =>
        !m.supportedGenerationMethods ||
        m.supportedGenerationMethods.includes("generateContent"),
    )
    .map((m) => (m.id || m.name).replace(/^models\//, ""))
    .filter(
      (id) =>
        name === "ollama" ||
        (!/whisper|guard|tts|audio|realtime|embedding|image|video|moderation|orpheus|sora|transcribe|gemma-.*safety/i.test(
          id,
        ) &&
          (name !== "codex" || /^(gpt-|o[134]|codex)/.test(id))),
    );
}
async function codexDirectory(
  ids = [...require("./profiles.cjs").profiles().keys()],
  lookup = account,
) {
  const results = await Promise.all(
    ["", ...ids].map(async (profile) => {
      try {
        return { profile, ...(await lookup("codex", profile)) };
      } catch {
        return { profile, status: "Check login", models: presets.codex };
      }
    }),
  );
  const available = results.filter(
    (row) => row.status === "Connected" && row.source === "Live",
  );
  if (!available.length) return results[0];
  const routes = new Map();
  for (const row of available)
    for (const model of row.models) {
      if (!routes.has(model)) routes.set(model, []);
      routes.get(model).push(row.profile);
    }
  const largest = [...available].sort(
    (a, b) => b.models.length - a.models.length,
  )[0];
  return {
    status: "Connected",
    source: "Live",
    models: [...new Set([...largest.models, ...routes.keys()])],
    routes: Object.fromEntries(routes),
    defaultStatus: results[0].status,
  };
}
function directory(providers) {
  const cache = new Map();
  return async function list(name, refresh = false) {
    if (!Object.hasOwn(catalog, name)) throw Error("Unknown provider");
    const old = cache.get(name);
    if (old && (!old.done || (!refresh && Date.now() - old.time < 180000)))
      return old.promise;
    const entry = { time: Date.now() };
    entry.promise = (async () => {
      const rows = [];
      if (["claude", "codex", "gemini"].includes(name)) {
        const details = await (
          name === "codex" ? codexDirectory() : account(name)
        ).catch(() => ({
          status: "Check login",
          models: presets[name],
        }));
        rows.push({ provider: name, via: "account", ...details });
      }
      if (name === "local")
        return [
          { provider: name, via: "local", status: "Offline", models: [""] },
        ];
      const configured = providers.settings().keys[name];
      if (configured || name === "ollama" || name === "groq") {
        let models = [],
          status = name === "ollama" ? "Not running" : "Connect";
        if (configured || name === "ollama")
          try {
            models = await remote(name, providers.key(name));
            status = models.length ? "Connected" : "No models";
          } catch {
            if (configured) status = "Check key";
          }
        const preferred = providers.settings().models[name];
        rows.push({
          provider: name,
          via: "api",
          status,
          source: models.length ? "Live" : "Presets",
          models: [
            ...new Set(
              [
                preferred,
                ...(models.length ? models : presets[name]),
                ...(!models.length ? [catalog[name].model] : []),
              ].filter(Boolean),
            ),
          ],
        });
      }
      return rows;
    })().finally(() => (entry.done = true));
    cache.set(name, entry);
    return entry.promise;
  };
}
module.exports = {
  codexDirectory,
  directory,
  parseGemini,
  account,
  codexModels,
};
