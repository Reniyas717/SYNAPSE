const { invoke } = require("./accounts.cjs");
function bucket(label, remaining, reset) {
  if (!Number.isFinite(remaining)) return null;
  return {
    label,
    remaining: Math.max(0, Math.min(100, Math.round(remaining))),
    reset: Number.isFinite(reset) && reset > 0 ? reset : null,
  };
}
function codexQuota(result) {
  const limits = result?.rateLimitsByLimitId?.codex ?? result?.rateLimits;
  const windows = [limits?.primary, limits?.secondary]
    .filter((w) => Number.isFinite(w?.usedPercent))
    .map((w) => {
      const minutes = w.windowDurationMins;
      const label =
        minutes === 10080
          ? "Week"
          : minutes > 0
            ? minutes % 1440 === 0
              ? minutes / 1440 + "d"
              : minutes % 60 === 0
                ? minutes / 60 + "h"
                : minutes + "m"
            : "Limit";
      return bucket(label, 100 - w.usedPercent, w.resetsAt * 1000);
    });
  return {
    plan: typeof limits?.planType === "string" ? limits.planType : "",
    windows,
  };
}
function googleQuota(data) {
  const groups = data?.command?.data?.groups ?? [];
  return {
    plan: "",
    windows: groups.flatMap((group) =>
      (group.buckets || [])
        .filter((b) => Number.isFinite(b.remaining_fraction))
        .map((b) => {
          const label = /week/i.test(b.window)
            ? "Week"
            : /five|5.hour/i.test(b.window + " " + b.name)
              ? "5h"
              : b.window || "Limit";
          return bucket(
            groups.length > 1 ? group.name + " " + label : label,
            b.remaining_fraction * 100,
            Date.parse(b.reset_time),
          );
        }),
    ),
  };
}
async function readQuota(name, profile) {
  if (name === "gemini") {
    const { out } = await invoke("agy", ["usage", "--json"], {
      timeout: 45000,
    });
    return googleQuota(JSON.parse(out));
  }
  if (name !== "codex") throw Error("Usage unavailable");
  const send = (method, id, params) =>
    JSON.stringify({ method, id, params }) + "\n";
  let quota;
  await invoke("codex", ["app-server"], {
    profile,
    input: send("initialize", 1, {
      clientInfo: { name: "synapse_studio", version: "0.5.2" },
    }),
    onLine: ({ id, result }, p) => {
      if (id === 1)
        p.stdin.write(
          send("initialized") + send("account/rateLimits/read", 2, {}),
        );
      if (id === 2) {
        quota = codexQuota(result);
        p.stdin.end();
        p.kill();
      }
    },
  });
  return quota;
}
function usage(read = readQuota) {
  const cache = new Map();
  return async (name, profile = "", refresh = false) => {
    if (
      !["codex", "gemini"].includes(name) ||
      typeof profile !== "string" ||
      (profile && name !== "codex")
    )
      throw Error("Unknown account");
    const key = name + "/" + profile,
      prev = cache.get(key);
    if (prev && (!prev.done || (!refresh && Date.now() - prev.at < 60000)))
      return prev.promise;
    const entry = {};
    entry.promise = read(name, profile)
      .then((q) => ({ ...q, at: Date.now() }))
      .catch(() => null)
      .finally(() => {
        entry.done = true;
        entry.at = Date.now();
      });
    cache.set(key, entry);
    return entry.promise;
  };
}
module.exports = { usage, codexQuota, googleQuota };
