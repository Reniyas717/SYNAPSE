const fs = require("node:fs");
const path = require("node:path");
function profiles(appData = process.env.APPDATA) {
  const found = new Map();
  if (!appData) return found;
  const root = path.join(appData, "multi-codex", "profiles");
  try {
    for (const item of fs.readdirSync(root, { withFileTypes: true })) {
      if (
        !item.isDirectory() ||
        !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(item.name)
      )
        continue;
      const home = path.join(root, item.name, "codex-home");
      if (fs.lstatSync(home, { throwIfNoEntry: false })?.isDirectory())
        found.set(item.name, home);
    }
  } catch {
    /* No readable local profile directory. */
  }
  return found;
}
function profileHome(id) {
  const home = profiles().get(id);
  if (!home)
    throw Error(
      "Codex profile unavailable. Choose a connected account in Models.",
    );
  return home;
}
function profileNames(appData = process.env.APPDATA) {
  const ids = [...profiles(appData).keys()].sort();
  const names = new Map();
  try {
    const rows = JSON.parse(
      fs
        .readFileSync(
          path.join(appData, "multi-codex", "profiles.json"),
          "utf8",
        )
        .replace(/^\uFEFF/, ""),
    );
    for (const row of rows) {
      if (typeof row?.name !== "string" || !ids.includes(row.id)) continue;
      const label = row.name
        .replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, "")
        .trim()
        .slice(0, 60);
      if (label && label !== row.id) names.set(row.id, label);
    }
  } catch {
    /* Unnamed accounts still have a stable local label. */
  }
  const used = new Set();
  return Object.fromEntries(
    ids.map((id, i) => {
      const base = names.get(id) || "Account " + (i + 1);
      let label = base,
        n = 1;
      while (used.has(label)) label = base + " (" + ++n + ")";
      used.add(label);
      return [id, label];
    }),
  );
}
module.exports = { profiles, profileHome, profileNames };
