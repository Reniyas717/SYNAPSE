"use strict";

const hints = [
  [
    /\b(await|async|Promise)\b/,
    "Async control flow",
    "What happens if the asynchronous operation rejects?",
  ],
  [
    /\b(for|while)\b/,
    "Loop invariants",
    "What changes on every iteration and why must this loop terminate?",
  ],
  [
    /\b(useState|useEffect)\b/,
    "React state",
    "Which update triggers a render and what happens when this component unmounts?",
  ],
  [
    /\b(if|switch|elif)\b/,
    "Branch coverage",
    "Which input reaches the least obvious branch? Trace what it returns.",
  ],
  [
    /\b(throw|catch|except|raise)\b/,
    "Error handling",
    "How would the caller distinguish a failure from a valid result?",
  ],
  [
    /\b(class|interface)\b/,
    "Object contracts",
    "What must every instance guarantee after construction?",
  ],
  [
    /\b(return|def|function)\b/,
    "Function contracts",
    "What input assumption does this function make, and what breaks if it is violated?",
  ],
];

function offline({ role, prompt, history }, files, rights) {
  const concepts = new Set();
  const questions = [];
  const notes = [];
  const findings = [];
  const edits = [];
  const trim =
    rights.canEdit &&
    /\b(trim|remove|strip|clean)\b.*\btrailing (?:white\s*space|spaces|tabs)\b/i.test(
      prompt,
    );
  for (const [path, text] of files) {
    const lines = text.split(/\r?\n/);
    const names = [];
    for (const match of text.matchAll(
      /\b(?:class|function|def|interface)\s+([\w$]+)/g,
    )) {
      names.push(match[1]);
      if (names.length >= 6) break;
    }
    notes.push(
      path +
        " · " +
        lines.length +
        " lines" +
        (names.length ? " · " + names.join(", ") : ""),
    );
    for (const [pattern, topic, question] of hints) {
      const line = lines.findIndex((value) => pattern.test(value));
      if (line >= 0) {
        concepts.add(topic);
        questions.push(path + ":" + (line + 1) + " — " + question);
      }
    }
    for (const [pattern, note] of [
      [/\b(?:TODO|FIXME)\b/, "Follow up on the unfinished work marker."],
      [/\bdebugger\s*;?$/, "Check for a leftover debugger statement."],
      [
        /catch\s*(?:\([^)]*\))?\s*\{\s*\}/,
        "This empty catch may hide a failure.",
      ],
      [/[ \t]$/, "Trailing whitespace detected."],
    ]) {
      const line = lines.findIndex((value) => pattern.test(value));
      if (line >= 0) findings.push(path + ":" + (line + 1) + " — " + note);
    }
    if (trim && text.length <= 80000 && edits.length < 8) {
      const content = text.replace(/[ \t]+/g, (gap, start) => {
        const next = text[start + gap.length];
        return next === undefined || next === "\r" || next === "\n" ? "" : gap;
      });
      if (content.trim() && content !== text) edits.push({ path, content });
    }
  }
  const turn = history.filter((x) => x.role === "assistant").length;
  const question =
    questions[turn % questions.length] ||
    "What input, output and failure case define this task?";
  const review =
    findings.slice(0, 8).join("\n") ||
    "No obvious markers found by the local checks. Run the relevant tests before drawing conclusions.";
  const detail = {
    architect:
      "Trace the entry point through these declarations. Which module owns state and which handles I/O?",
    reviewer: review,
    debugger:
      review +
      "\nReproduce the failure with one input and compare the first unexpected value with the expected one.",
    builder: trim
      ? edits.length
        ? "Review the whitespace changes. In strings and Markdown, spaces may be meaningful."
        : "No eligible whitespace edits found."
      : review +
        "\nFor a local edit, ask “remove trailing spaces”. General implementation needs a connected model.",
    examiner: "Viva practice · ungraded\n" + question,
    tester:
      "Write a failing test for the smallest input and one for a boundary value.\n" +
      question,
    researcher:
      "Form a hypothesis before testing. Record the input, predicted behavior and actual result.\n" +
      question,
    mentor:
      question +
      "\nExplain the result in your own words before you run the code.",
  }[role];
  const summary = files.size
    ? notes.join("\n")
    : "Select a source file for code-specific feedback.";
  return {
    reply: "Local analysis · pattern checks only\n" + summary + "\n\n" + detail,
    edits,
    commands: [],
    concepts: [...concepts],
  };
}

module.exports = { offline };
