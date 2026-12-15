const exec = require("node:util").promisify(
  require("node:child_process").execFile,
);
module.exports = async function git(cwd, action = "status", value = "") {
  const activity = ["log", "--branches", "--remotes", "--no-show-signature"];
  const args = {
    activity: [
      ...activity,
      "--since-as-filter=367 days ago",
      "--date=format-local:%Y-%m-%d",
      "--format=%cd",
    ],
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
  if (action === "day" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(value + "T00:00:00");
    if (!Number.isFinite(date.getTime())) throw Error("Invalid date");
    const start = date.getTime() / 1000;
    date.setDate(date.getDate() + 1);
    args.day = [
      ...activity,
      "--since-as-filter=@" + start,
      "--until=@" + (date.getTime() / 1000 - 1),
      "-30",
      "--format=%h %s",
    ];
  }
  if (!Object.hasOwn(args, action)) throw Error("Invalid Git request");
  const { stdout } = await exec(
    "git",
    ["-c", "core.fsmonitor=false", "-c", "core.hooksPath=NUL", ...args[action]],
    { cwd, windowsHide: true, timeout: 15000, maxBuffer: 2e6 },
  );
  if (action === "activity") {
    const counts = {};
    for (const day of stdout.split(/\r?\n/)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(day)) counts[day] = (counts[day] || 0) + 1;
    }
    return counts;
  }
  return stdout.slice(0, 80000);
};
