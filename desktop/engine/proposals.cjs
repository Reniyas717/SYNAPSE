"use strict";
const { allowedPath } = require("./context.cjs");

function labels(items, length, count) {
  if (!Array.isArray(items)) return [];
  const cleaned = items
    .filter(
      (text) =>
        typeof text === "string" &&
        text.trim() &&
        text.length <= length &&
        !/[\x00-\x1f\x7f]/.test(text),
    )
    .map((text) => text.trim());
  return [...new Set(cleaned)].slice(0, count);
}

function proposal(data, files, rights) {
  if (typeof data.reply !== "string" || !data.reply.trim())
    throw Error("The model did not return an explanation.");
  const result = {
    reply: data.reply.trim().slice(0, 12000),
    edits: [],
    commands: rights.canSuggest ? labels(data.commands, 400, 4) : [],
    concepts: labels(data.concepts, 100, 3),
  };
  if (
    rights.canScore &&
    Number.isInteger(data.score) &&
    data.score >= 0 &&
    data.score <= 100
  )
    result.score = data.score;
  if (!rights.canEdit || data.edits == null) return result;
  if (!Array.isArray(data.edits) || data.edits.length > 8)
    throw Error("Request at most eight edits at a time.");
  const targets = new Set();
  for (const change of data.edits) {
    if (
      !allowedPath(change?.path) ||
      typeof change.content !== "string" ||
      !change.content.trim() ||
      change.content.includes("\0") ||
      change.content.length > 80000
    ) {
      throw Error(
        "An edit had an invalid path or content. No changes were proposed.",
      );
    }
    const id = change.path.toLowerCase().replaceAll("\\", "/");
    if (targets.has(id))
      throw Error("Duplicate edit targets. Ask for one change per file.");
    targets.add(id);
    const before = files.get(change.path);
    if (before !== change.content)
      result.edits.push({ path: change.path, content: change.content });
  }
  return result;
}

module.exports = { proposal };
