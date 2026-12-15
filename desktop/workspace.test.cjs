const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { project } = require("./files.cjs");
function lab(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "synapse-case-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return project(root);
}
test("nested create and compare before write", (t) => {
  const p = lab(t);
  p.write("a/index.js", "one", null);
  assert.throws(() => p.write("a/index.js", "two", null));
  assert.throws(() => p.write("a/index.js", "two", "stale"));
  assert.equal(p.read("a/index.js"), "one");
  p.write("a/index.js", "two", "one");
  assert.equal(p.read("a/index.js"), "two");
});
test("no parent paths, absolute paths, git internals or filesystem aliases", (t) => {
  const p = lab(t);
  for (const name of [
    "../file",
    "./test",
    "/tmp/test",
    "sub/../../file",
    "C:/data",
    "x\\..\\f",
    ".git/config",
    "a/NUL.txt",
    "x:stuff",
  ])
    assert.throws(() => p.resolve(name, true));
  p.write("x", "source", null);
  fs.linkSync(path.join(p.root, "x"), path.join(p.root, "y"));
  assert.throws(() => p.read("y"));
});
test("project search returns source lines without dependency trees", async (t) => {
  const p = lab(t);
  p.write("lib/a.js", "// one\nconst a = 42", null);
  p.write("node_modules/ignored.js", "42", null);
  const results = await require("./search.cjs")(p, "42");
  assert.deepEqual(results, [
    { path: "lib/a.js", line: 2, text: "const a = 42" },
  ]);
});
test(
  "SQLite checkpoints and thread metadata are project scoped",
  { skip: Number(process.versions.node.split(".")[0]) < 22 },
  () => {
    const db = require("./store.cjs")(":memory:");
    db.set("a", [1]);
    assert.deepEqual(db.get("a"), [1]);
    assert.deepEqual(db.get("b", []), []);
    db.remember("a", "file", "previous", "current");
    const { id } = db.checkpoints("a")[0];
    assert.equal(db.snapshot("a", id).after, "previous");
    assert.equal(db.snapshot("b", id), undefined);
  },
);
test("Arena tests an isolated edit and leaves the source unchanged", async (t) => {
  const p = lab(t),
    git = (...args) =>
      require("node:child_process").execFileSync("git", args, {
        cwd: p.root,
        windowsHide: true,
      });
  git("init", "-q");
  git("config", "core.autocrlf", "false");
  p.write("sum.test.cjs", 'throw Error("old")', null);
  git("add", "sum.test.cjs");
  git(
    "-c",
    "user.name=Demo",
    "-c",
    "user.email=demo@example.invalid",
    "commit",
    "-qm",
    "fixture",
  );
  const arena = require("./arena.cjs");
  const dir = await arena.stage(p, [
    {
      path: "sum.test.cjs",
      before: p.read("sum.test.cjs"),
      after: 'require("node:assert").equal(2+2,4)',
    },
  ]);
  t.after(() => {
    if (
      path.dirname(dir) === os.tmpdir() &&
      path.basename(dir).startsWith("synapse-arena-")
    )
      fs.rmSync(dir, { recursive: true, force: true });
  });
  const result = await arena.test(p, dir);
  assert.ok(result.success, result.output);
  assert.equal(p.read("sum.test.cjs"), 'throw Error("old")');
  await assert.rejects(arena.test(p, p.root));
});
test("file icons resolve exact names, mixed case, compound suffixes and folders", () => {
  const { iconFor } = require("./fileIcons.cjs");
  assert.equal(iconFor("src/App.TSX"), "react_ts");
  assert.equal(iconFor("api.d.ts"), "typescript-def");
  assert.equal(iconFor(".gitignore"), "git");
  assert.equal(iconFor("package.json"), "nodejs");
  assert.equal(iconFor("unknown.xyzzy"), "file");
  assert.equal(iconFor("constructor"), "file");
  assert.equal(iconFor("src", true, true), "folder-src-open");
});

test("calendar spans leap day, aligns weekdays and stops at today", () => {
  const { calendar, intensity } = require("./calendar.cjs");
  const now = new Date(2024, 2, 1);
  const year = calendar({ "2024-02-29": 5 }, true, now);
  assert.equal(year.length, 365);
  assert.equal(new Set(year.map((d) => d.key)).size, 365);
  assert.equal(year.at(-2).count, 5);
  assert.equal(year.at(-1).row, 6);
  assert.equal(year.at(-1).key, "2024-03-01");
  const mini = calendar({}, false, now);
  assert.equal(mini[0].row, 1);
  assert.equal(mini.at(-1).col, 13);
  assert.deepEqual(
    [0, 1, 3, 10, 100].map((n) => intensity(n, 100)),
    [0, 1, 2, 3, 4],
  );
});

test("activity counts shared Git commits once across branches and filters by local day", async (t) => {
  const p = lab(t);
  const run = require("./git.cjs");
  const git = (...args) =>
    require("node:child_process").execFileSync(
      "git",
      [
        "-c",
        "user.name=Test",
        "-c",
        "user.email=test@example.invalid",
        "-c",
        "commit.gpgSign=false",
        ...args,
      ],
      { cwd: p.root, windowsHide: true },
    );
  git("init", "-q");
  assert.deepEqual(await run(p.root, "activity"), {});
  git("commit", "--allow-empty", "-qm", "First");
  git("branch", "feature");
  git("commit", "--allow-empty", "-qm", "Second");
  const key = require("./calendar.cjs").dateKey(new Date());
  assert.deepEqual(await run(p.root, "activity"), { [key]: 2 });
  assert.equal((await run(p.root, "day", key)).trim().split("\n").length, 2);
  assert.equal(await run(p.root, "day", "2001-01-01"), "");
  await assert.rejects(run(p.root, "day", "--all"));
});
test("history lanes fork at a merge and meet again at the shared parent", () => {
  const { layout } = require("./lanes.cjs");
  const graph = layout([
    { hash: "merge", parents: ["first", "second"] },
    { hash: "second", parents: ["base"] },
    { hash: "first", parents: ["base"] },
    { hash: "base", parents: [] },
  ]);
  assert.deepEqual(
    graph.map((r) => r.at),
    [0, 1, 0, 0],
  );
  assert.deepEqual(
    graph[0].edges.map((e) => e.to),
    [0, 1],
  );
  assert.notEqual(graph[0].color, graph[1].color);
  assert.equal(graph[2].edges.filter((e) => !e.top && e.to === 0).length, 2);
  assert.ok(graph[3].edges.every((e) => e.top));
});
test("history reads refs, distinguishes current ancestry and handles an empty repo", async (t) => {
  const p = lab(t);
  const run = require("./git.cjs");
  const git = (...args) =>
    require("node:child_process").execFileSync(
      "git",
      [
        "-c",
        "user.name=Demo",
        "-c",
        "user.email=test@example.invalid",
        "-c",
        "commit.gpgSign=false",
        ...args,
      ],
      { cwd: p.root, windowsHide: true },
    );
  git("init", "-q", "-b", "main");
  assert.deepEqual((await run(p.root, "graph")).rows, []);
  git("commit", "--allow-empty", "-qm", "Initial");
  git("switch", "-qc", "other");
  git("commit", "--allow-empty", "-qm", "feat: subject | with punctuation");
  git("tag", "v2");
  git("switch", "-q", "main");
  const { rows } = await run(p.root, "graph");
  assert.equal(rows.length, 2);
  assert.equal(rows[0].subject, "feat: subject | with punctuation");
  assert.equal(rows[0].author, "Demo");
  assert.equal(rows[0].parents[0], rows[1].hash);
  assert.ok(rows[0].refs.some((r) => r.kind === "tag" && r.name === "v2"));
  assert.ok(rows[1].head);
  assert.equal((await run(p.root, "graph", { current: true })).rows.length, 1);
  assert.equal(
    (await run(p.root, "graph", { offset: 1 })).rows[0].hash,
    rows[1].hash,
  );
  await assert.rejects(run(p.root, "graph", { offset: -1 }));
});
