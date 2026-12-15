const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const exec = require("node:util").promisify(
  require("node:child_process").execFile,
);
const { project } = require("./files.cjs");
const pools = new Map();
const git = (cwd, ...args) =>
  exec(
    "git",
    [
      "-c",
      "core.hooksPath=" + (process.platform === "win32" ? "NUL" : "/dev/null"),
      ...args,
    ],
    { cwd, windowsHide: true, timeout: 45000 },
  );
async function stage(base, edits) {
  if (!edits.length) throw Error("No patch to test");
  const root = base.root;
  if ((await git(root, "rev-parse", "--show-prefix")).stdout.trim())
    throw Error("Open the repository root for Arena");
  if ((await git(root, "status", "--porcelain")).stdout.trim())
    throw Error(
      "Commit or stash local changes before creating a comparison worktree",
    );
  for (const edit of edits) {
    if (edit.before !== null && base.read(edit.path) !== edit.before)
      throw Error("Source changed. Run the comparison again.");
  }
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "synapse-arena-"));
  await git(root, "worktree", "add", "--detach", cwd, "HEAD");
  const copy = project(cwd);
  try {
    for (const edit of edits) copy.write(edit.path, edit.after, edit.before);
  } catch (e) {
    throw Error(e.message + " · Inspect " + cwd);
  }
  pools.set(cwd, root);
  return cwd;
}
async function test(base, cwd) {
  if (pools.get(cwd) !== base.root)
    throw Error("Select a worktree from this session");
  const env = { ...process.env, ELECTRON_RUN_AS_NODE: "1" };
  delete env.GROQ_API_KEY;
  const start = Date.now();
  try {
    const { stdout, stderr } = await exec(process.execPath, ["--test"], {
      cwd,
      env,
      windowsHide: true,
      timeout: 30000,
      maxBuffer: 500000,
    });
    return {
      elapsed: Date.now() - start,
      output: stdout + stderr,
      success: true,
    };
  } catch (e) {
    return {
      elapsed: Date.now() - start,
      output: (e.stdout || "") + (e.stderr || e.message),
      success: false,
    };
  }
}
module.exports = { stage, test };
