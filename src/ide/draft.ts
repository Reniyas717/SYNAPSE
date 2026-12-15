import type { Challenge } from "./challenges";
import { type Files, fileError } from "./files";
import { starter } from "./starters";

export type Draft = { files: Files; active: string };
export type ImportedFile = { name: string; content: string };

export function draftFor(
  key: string,
  task: Challenge,
  imported?: ImportedFile,
): Draft {
  const first = "solution.js";
  let draft: Draft = {
    files: { [first]: starter(task, first) },
    active: first,
  };
  try {
    const saved = JSON.parse(
      localStorage.getItem(key) || "null",
    ) as Draft | null;
    if (
      saved &&
      Object.hasOwn(saved.files, saved.active) &&
      Object.entries(saved.files).every(
        ([name, text]) => !fileError(name, {}) && typeof text === "string",
      )
    ) {
      draft = saved;
    }
  } catch {
    /* An unreadable local draft should not block the workspace. */
  }
  if (imported) {
    const name = imported.name.split("/").pop() || "import.txt";
    const path = fileError(name, {}) ? "import.txt" : name;
    let target = path;
    for (
      let i = 1;
      target in draft.files && draft.files[target] !== imported.content;
      i++
    ) {
      target = "copy-" + i + "-" + path;
    }
    draft = {
      active: target,
      files: { ...draft.files, [target]: imported.content },
    };
  }
  return draft;
}
