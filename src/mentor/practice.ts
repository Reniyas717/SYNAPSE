import type { MentorRequest } from "./protocol";

export function practice({ code, kind, task, history }: MentorRequest): string {
  const statement = code
    .split("\n")
    .find((line) => /\b(if|while|for|return|switch)\b/.test(line))
    ?.trim()
    .slice(0, 85);
  const target = statement ? " `" + statement + "`" : " the first operation";
  const search = /binary search/i.test(task);
  const hints = search
    ? [
        "Which property of a sorted list lets you discard several elements at once?",
        "Compare the middle value with your target. If the target is smaller, which side can you rule out?",
        "Trace a two-element list with a missing target. Does your range shrink after every comparison?",
        "Draw the search interval after each update. Once you inspect the middle index, exclude it from the next interval.",
      ]
    : [
        "Write down one small input and its expected result. What needs to stay true as you process the input?",
        "Trace" + target + ". Which values change, and which must stay fixed?",
        "Test the smallest valid input and a repeated value. Where does the first unexpected value appear?",
        "Isolate that step in a small function and test it on its own before rerunning the full program.",
      ];
  if (kind === "hint") return hints[Math.min(history.length, hints.length - 1)];
  return [
    "Explain your approach. Why did you choose" + target + "?",
    "Pick a concrete example. What happens to the values just before and after" +
      target +
      "?",
    search
      ? "How would you check that a missing target never causes an infinite loop?"
      : "What boundary case could break your approach? Describe a test and its expected result.",
    "Practice complete. Review your answers against the code. Did you justify a choice, trace an example and predict a boundary case? Practice answers are ungraded.",
  ][history.length];
}
