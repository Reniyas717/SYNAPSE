const exec = require("node:util").promisify(
  require("node:child_process").execFile,
);
module.exports = async function git(cwd, action = "status", value = "") {
  if (action === "graph") {
    const { offset = 0, current = false } = value || {};
    if (
      !Number.isSafeInteger(offset) ||
      offset < 0 ||
      typeof current !== "boolean"
    )
      throw Error("Invalid history page");
    const run = async (args) =>
      (
        await exec(
          "git",
          ["-c", "core.fsmonitor=false", "-c", "core.hooksPath=NUL", ...args],
          { cwd, windowsHide: true, timeout: 15000, maxBuffer: 4e6 },
        )
      ).stdout;
    const head = await run(["rev-parse", "--verify", "--quiet", "HEAD"]).catch(
      (e) => {
        if (e.code === 1) return "";
        throw e;
      },
    );
    if (!head && current) return { rows: [], more: false };
    const log = await run([
      "log",
      "--date-order",
      "--no-show-signature",
      "--no-color",
      "--decorate=full",
      "--skip=" + offset,
      "-101",
      "-z",
      "--format=%H%x00%P%x00%an%x00%ct%x00%D%x00%s",
      ...(head ? ["HEAD"] : []),
      ...(current ? [] : ["--branches", "--remotes", "--tags"]),
      "--",
    ]);
    const fields = log.split("\0");
    const rows = [];
    for (let i = 0; i + 5 < fields.length; i += 6) {
      const [hash, parents, author, epoch, labels, subject] = fields.slice(
        i,
        i + 6,
      );
      const refs = labels
        .split(", ")
        .filter(Boolean)
        .map((label) => {
          const ref = label.replace(/^HEAD -> /, "");
          const kind = ref.startsWith("tag: ")
            ? "tag"
            : ref.startsWith("refs/remotes/")
              ? "remote"
              : "branch";
          return {
            kind,
            name: ref.replace(/^(tag: )?refs\/(heads|tags|remotes)\//, ""),
          };
        });
      rows.push({
        hash,
        parents: parents ? parents.split(" ") : [],
        author,
        time: Number(epoch) * 1000,
        refs,
        subject,
        head: hash === head.trim(),
      });
    }
    return { rows: rows.slice(0, 100), more: rows.length > 100 };
  }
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

    diff: ["diff", "--no-ext-diff", "--no-textconv", "HEAD", "--"],
  };
  if (/^[\w][\w./-]*$/.test(value)) {
    args.switch = ["switch", value];
    args.create = ["switch", "-c", value];
    if (/^[a-f0-9]{7,64}$/.test(value)) {
      const flags = [
        "show",
        "--no-color",
        "--no-ext-diff",
        "--no-textconv",
        "--diff-merges=first-parent",
      ];
      args.show = [...flags, value, "--"];
      args.patch = [...flags, "--format=%b", "--patch", value, "--"];
    }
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
