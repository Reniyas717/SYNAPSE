const fs = require("node:fs"),
  path = require("node:path");
if (process.platform !== "win32" || process.arch !== "x64")
  throw Error("Build this package on x64 Windows.");
const runtime = path.dirname(require("electron"));
const root = path.join(__dirname, "release", "Synapse Studio 0.4");
const target = path.join(root, "resources", "app");
const copy = (src, dest, filter) =>
  fs.cpSync(src, dest, { recursive: true, filter });
copy(runtime, root, (src) => !src.endsWith("default_app.asar"));
fs.renameSync(
  path.join(root, "electron.exe"),
  path.join(root, "Synapse Studio.exe"),
);
fs.mkdirSync(target, { recursive: true });
for (const name of [
  "main.cjs",
  "native.cjs",
  "arena.cjs",
  "preload.cjs",
  "store.cjs",
  "files.cjs",
  "search.cjs",
  "git.cjs",
  "providers.cjs",
  "shell.cjs",
  "dist",
  "engine",
]) {
  copy(
    path.join(__dirname, name),
    path.join(target, name),
    (src) => !src.endsWith(".test.cjs") && !src.endsWith(".png"),
  );
}
const pty = path.dirname(require.resolve("node-pty/package.json"));
for (const name of ["lib", "package.json", "LICENSE", "prebuilds/win32-x64"]) {
  copy(
    path.join(pty, name),
    path.join(target, "node_modules/node-pty", name),
    (src) => !src.endsWith(".pdb"),
  );
}
fs.writeFileSync(
  path.join(target, "package.json"),
  JSON.stringify({
    name: "synapse-studio",
    productName: "Synapse Studio",
    version: "0.4.0",
    main: "main.cjs",
  }),
);
console.log(root);
