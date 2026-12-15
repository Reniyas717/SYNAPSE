import type { Challenge } from "./challenges";

export const entries = {
  JavaScript: "solution.js",
  TypeScript: "solution.ts",
  Python: "solution.py",
  C: "solution.c",
  "C++": "solution.cpp",
  Java: "Main.java",
};

export function starter(c: Challenge, file: string): string {
  const bug = c.id === "bugforge",
    pair = c.id === "pairs",
    peak = c.id === "peak";
  const cpp = file.endsWith(".cpp"),
    java = file.endsWith(".java"),
    ts = file.endsWith(".ts");
  const type = pair ? (java ? "boolean" : "bool") : "int";
  if (c.id === "project") {
    if (java)
      return 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Hello, Synapse");\n  }\n}\n';
    if (cpp || file.endsWith(".c"))
      return '#include <stdio.h>\nint main(void) {\n  puts("Hello, Synapse");\n  return 0;\n}\n';
    return file.endsWith(".py")
      ? 'print("Hello, Synapse")\n'
      : 'console.log("Hello, Synapse");\n';
  }
  if (file.endsWith(".py")) {
    return (
      "def solve(a" +
      (peak ? "" : ", target") +
      "):\n" +
      (bug
        ? "    lo, hi = 0, len(a) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if a[mid] == target:\n            return mid\n        if a[mid] < target:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1\n"
        : "    # Write your solution here\n    pass\n")
    );
  }
  const js = file.endsWith(".js") || ts;
  const head = js
    ? "function solve(a" +
      (ts ? ": number[]" : "") +
      (peak ? "" : ts ? ", target: number" : ", target")
    : (java
        ? "class Main {\n  static "
        : cpp
          ? "#include <vector>\n"
          : "#include <stdbool.h>\n") +
      type +
      " solve(" +
      (java ? "int[] a" : cpp ? "std::vector<int> a" : "int *a, int n") +
      (peak ? "" : ", int target");
  const lines = bug
    ? [
        (js ? "let" : "int") +
          " lo = 0, hi = " +
          (cpp ? "(int)a.size()" : js || java ? "a.length" : "n") +
          " - 1;",
        "while (lo <= hi) {",
        js
          ? "  const mid = Math.floor((lo + hi) / 2);"
          : "  int mid = (lo + hi) / 2;",
        "  if (a[mid] == target) return mid;",
        "  if (a[mid] < target) lo = mid + 1;",
        "  else hi = mid - 1;",
        "}",
        "return -1;",
      ]
    : [
        "// Write your solution here",
        "return " + (pair ? "false" : "-1") + ";",
      ];
  return (
    head +
    ") {\n" +
    lines.map((line) => (java ? "    " : "  ") + line).join("\n") +
    (java ? "\n  }\n}\n" : "\n}\n")
  );
}
