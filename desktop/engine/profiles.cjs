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
module.exports = { profiles, profileHome };
