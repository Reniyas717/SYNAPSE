import test from "node:test";
import assert from "node:assert/strict";
import { challenges } from "./challenges";
import { starter } from "./starters";
import { evaluate, instrument } from "./harness";
import { fileError } from "./files";
import { scaffold, templates } from "./frameworks";

function run(index: number, code: string) {
  const task = challenges[index];
  const lines: string[] = [];
  // Fixture strings are static and controlled by this test.
  new Function("console", instrument(code, "javascript", task))({
    log: (line: string) => lines.push(line),
  });
  return evaluate(lines.join("\n"), task);
}

test("correct submissions satisfy the visible edge cases", () => {
  assert.equal(
    run(0, "function solve(a, target) { return a.indexOf(target); }").passed,
    true,
  );
  assert.equal(
    run(
      1,
      "function solve(a, t) { return a.some((v, i) => a.slice(i+1).includes(t-v)); }",
    ).passed,
    true,
  );
  assert.equal(
    run(
      2,
      "function solve(a) { return a.filter((v,i)=>v>a[i-1] && v>a[i+1]).length; }",
    ).passed,
    true,
  );
});

test("BugForge catches the planted duplicate bug and accepts its repair", () => {
  const broken = run(3, starter(challenges[3], "solution.js"));
  assert.equal(broken.passed, false);
  assert.match(broken.text, /expected 0/);
  assert.equal(
    run(3, "function solve(a,t) {return a.indexOf(t);}").passed,
    true,
  );
});

test("empty submissions never pass a challenge", () => {
  for (const task of challenges.filter((c) => c.tests.length)) {
    assert.equal(evaluate("", task).passed, false);
  }
});

test("workspace filenames cannot shadow directories or traverse parents", () => {
  for (const name of [
    "../app.js",
    "foo//bar",
    "src",
    "src/app.js/test",
    "constructor",
    "/shell",
  ]) {
    assert.ok(fileError(name, { "src/app.js": "" }));
  }
  assert.equal(fileError("src/lib.ts", { "src/app.js": "" }), null);
});

test("framework starters include a development command and valid files", () => {
  for (const name of templates) {
    const files = scaffold(name);
    assert.ok(JSON.parse(files["package.json"]).scripts.dev);
    for (const path of Object.keys(files))
      assert.equal(fileError(path, {}), null);
  }
});
