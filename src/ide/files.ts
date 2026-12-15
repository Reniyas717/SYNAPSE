export type Files = Record<string, string>;

const languages: Record<string, string> = {
  py: "python",
  js: "javascript",
  mjs: "javascript",
  jsx: "javascript",
  ts: "typescript",
  tsx: "typescript",
  json: "json",
  html: "html",
  css: "css",
  md: "markdown",
  java: "java",
  c: "c",
  cpp: "cpp",
  h: "cpp",
  sh: "shell",
  vue: "html",
  txt: "plaintext",
};

export function languageOf(file: string) {
  return languages[file.split(".").pop()?.toLowerCase() ?? ""] ?? "plaintext";
}

export function fileError(name: string, files: Files): string | null {
  if (
    !name ||
    name.length > 140 ||
    name
      .split("/")
      .some(
        (part) =>
          !/^[A-Za-z0-9_@-][A-Za-z0-9_.@-]*$/.test(part) ||
          part === "node_modules" ||
          part in Object.prototype,
      )
  )
    return "Use a relative path like src/index.js. Hidden and reserved paths are unavailable.";
  if (
    Object.keys(files).some(
      (path) =>
        path === name ||
        path.startsWith(name + "/") ||
        name.startsWith(path + "/"),
    )
  )
    return "A file or directory already occupies that path.";
  return null;
}
