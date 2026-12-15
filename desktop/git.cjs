const exec = require("node:util").promisify(
  require("node:child_process").execFile,
);
module.exports = async function git(cwd, action = "status", value = "") {
  const args = {
    status: ["status", "--short", "--branch"],
    branches: ["branch", "--format=%(refname:short)"],
    history: ["log", "-12", "--format=%h %s"],
    diff: ["diff", "--no-ext-diff", "--no-textconv", "HEAD", "--"],
  };
  if (/^[\w][\w./-]*$/.test(value)) {
    args.switch = ["switch", value];
    args.create = ["switch", "-c", value];
    if (/^[a-f0-9]{7,40}$/.test(value))
      args.show = ["show", "--no-ext-diff", "--no-textconv", value, "--"];
  }
  if (!Object.hasOwn(args, action)) throw Error("Invalid Git request");
  const { stdout } = await exec(
    "git",
    ["-c", "core.fsmonitor=false", "-c", "core.hooksPath=NUL", ...args[action]],
    { cwd, windowsHide: true, timeout: 15000, maxBuffer: 2e6 },
  );
  return stdout.slice(0, 80000);
};
