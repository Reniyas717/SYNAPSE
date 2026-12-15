import type { Challenge } from "./challenges";

export const marker = "___SYNAPSE_TEST___";

export function instrument(code: string, lang: string, challenge: Challenge) {
  if (!challenge.tests.length) return code;
  const peak = challenge.id === "peak";
  const java = lang === "java",
    cpp = lang === "cpp",
    pair = challenge.id === "pairs";
  const calls = challenge.tests
    .map(([a, target], index) => {
      const args = peak ? "" : ", " + target;
      const input = JSON.stringify(a) + args;
      if (lang === "python")
        return `print("\\n${marker}" + __import__("json").dumps(solve(${input})))`;
      if (lang === "javascript" || lang === "typescript")
        return `console.log("\\n${marker}" + JSON.stringify(solve(${input})));`;
      const values = "{" + a.join(",") + "}";
      if (java)
        return `System.out.println("\\n${marker}" + solve(new int[]${values}${args}));`;
      const array = cpp ? values : `v${index}, ${a.length}`;
      const decl = cpp
        ? ""
        : `int v${index}[] = ${a.length ? values : "{0}"}; `;
      const call = `solve(${array}${args})`;
      return pair
        ? `${decl}printf("\\n${marker}%s\\n", ${call} ? "true" : "false");`
        : `${decl}printf("\\n${marker}%d\\n", ${call});`;
    })
    .join("\n");
  if (java)
    return code.replace(
      /}\s*$/,
      `\npublic static void main(String[] args) {\n${calls}\n}\n}`,
    );
  if (cpp || lang === "c")
    return (
      code +
      "\n#include <stdio.h>\nint main(void) {\n" +
      calls +
      "\nreturn 0;\n}"
    );
  return code + "\n\n" + calls;
}

export function evaluate(output: string, challenge: Challenge) {
  const lines = output.split(/\r?\n/);
  const results = lines
    .filter((line) => line.startsWith(marker))
    .map((line) => line.slice(marker.length));
  const logs = lines
    .filter((line) => !line.startsWith(marker))
    .join("\n")
    .trim();
  let count = 0;
  const report = challenge.tests.map(([array, target, expected], index) => {
    const pass = results[index] === String(expected);
    if (pass) count++;
    const args =
      JSON.stringify(array) + (challenge.id === "peak" ? "" : ", " + target);
    return `${pass ? "✓" : "×"} solve(${args}) → ${results[index] ?? "no result"}${pass ? "" : ", expected " + expected}`;
  });
  if (report.length) report.unshift(`${count}/${report.length} tests passed`);
  return {
    passed: count === challenge.tests.length && results.length === count,
    text:
      [logs, ...report].filter(Boolean).join("\n") ||
      "Finished without output.",
  };
}
