"use strict";

const sensitive =
  /(?:^|\/)(?:\.env(?:\..*)?|\.npmrc|\.netrc|\.pypirc|\.git(?:\/.*)?|id_(?:rsa|ed25519|ecdsa)|[^/]+\.(?:pem|key|p12|pfx))$/i;

function allowedPath(value) {
  if (typeof value !== "string" || !value || value.length > 512) return false;
  const name = value.replaceAll("\\", "/");
  return (
    !/[\x00-\x1f:*?"<>|]/.test(name) &&
    !sensitive.test(name) &&
    !name.split("/").some((part) => !part || /[. ]$/.test(part))
  );
}

// Tools receive snapshots only. Model-provided paths are never read from disk.
function selection(files) {
  if (!Array.isArray(files) || files.length > 20)
    throw Error("Select up to 20 files.");
  const snapshots = new Map();
  let bytes = 0;
  for (const file of files) {
    if (
      !file ||
      !allowedPath(file.path) ||
      typeof file.content !== "string" ||
      file.content.includes("\0") ||
      snapshots.has(file.path)
    ) {
      throw Error(
        "Choose distinct project text files and remove private key or configuration files.",
      );
    }
    bytes += Buffer.byteLength(file.content);
    if (bytes > 1024 * 1024)
      throw Error("Choose a smaller selection (1 MiB total).");
    snapshots.set(file.path, file.content);
  }
  return snapshots;
}

function preview(files) {
  const limit = Math.floor(10000 / Math.max(files.size, 1));
  return Array.from(files, ([path, text]) => ({
    path,
    characters: text.length,
    content: text.slice(0, limit),
    truncated: text.length > limit,
  }));
}

function inspect(files, request) {
  if (request.tool === "read") {
    const source = files.get(request.path);
    if (source === undefined) return { error: "Path outside selection" };
    const offset = Number.isSafeInteger(request.offset)
      ? Math.max(0, request.offset)
      : 0;
    return {
      path: request.path,
      offset,
      content: source.slice(offset, offset + 6000),
      end: offset + 6000 >= source.length,
    };
  }
  if (request.tool === "search") {
    if (
      typeof request.query !== "string" ||
      !request.query ||
      request.query.length > 120
    )
      return { error: "Search for 1 to 120 literal characters" };
    const matches = [];
    for (const [path, source] of files) {
      let line = 0;
      for (const text of source.split("\n")) {
        line++;
        const index = text.indexOf(request.query);
        if (index >= 0)
          matches.push({
            path,
            line,
            text: text.slice(Math.max(0, index - 60), index + 160),
          });
        if (matches.length >= 16) return { matches, limitReached: true };
      }
    }
    return { matches };
  }
  return { error: "Only read and search are available" };
}

module.exports = { selection, preview, inspect, allowedPath };
