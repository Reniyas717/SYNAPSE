const { passed } = require("./grade.cjs");
const assert = require("node:assert/strict");
for (const [mark, expected] of [
  [39, false],
  [40, true],
  [41, true],
]) {
  require("node:test").test("mark " + mark, () => {
    assert.equal(passed(mark), expected);
  });
}
