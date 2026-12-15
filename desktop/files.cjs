const fs = require("node:fs"),
  path = require("node:path");
const skipped = new Set([
  ".git",
  ".next",
  "node_modules",
  ".venv",
  "dist",
  "coverage",
  "__pycache__",
  "release",
]);
function project(folder) {
  const root = fs.realpathSync(folder);
  function resolve(name, create = false) {
    if (typeof name !== "string" || !name || name.length > 1024)
      throw Error("Select a project file");
    let full = root;
    for (const part of name.split("/")) {
      if (
        !part ||
        /[\\:\0]|[. ]$/.test(part) ||
        part.toLowerCase() === ".git" ||
        /^(con|aux|nul|prn|com\d|lpt\d)(\.|$)/i.test(part)
      )
        throw Error("Invalid workspace path");
      full = path.join(full, part);
      const info = fs.lstatSync(full, { throwIfNoEntry: false });
      if (info?.isSymbolicLink() || (info?.isFile() && info.nlink > 1))
        throw Error("Linked paths are excluded");
      if (!info && !create) throw Error("File not found: " + name);
    }
    return full;
  }
  function list(dir = "") {
    const here = dir ? resolve(dir) : root;
    return fs
      .readdirSync(here, { withFileTypes: true })
      .filter(
        (e) =>
          !skipped.has(e.name) &&
          !e.isSymbolicLink() &&
          (e.isDirectory() || e.isFile()),
      )
      .map((e) => ({
        path: dir ? dir + "/" + e.name : e.name,
        name: e.name,
        dir: e.isDirectory(),
      }))
      .sort(
        (a, b) => Number(b.dir) - Number(a.dir) || a.name.localeCompare(b.name),
      );
  }
  function read(name) {
    const full = resolve(name),
      stat = fs.statSync(full);
    if (!stat.isFile() || stat.size > 2e6)
      throw Error("Open a text file under 2 MB");
    const data = fs.readFileSync(full);
    if (data.includes(0) || !require("node:buffer").isUtf8(data))
      throw Error("Only UTF-8 text files are supported");
    return data.toString();
  }
  function write(name, content, before) {
    const full = resolve(name, true);
    if (typeof content !== "string" || Buffer.byteLength(content) > 2e6)
      throw Error("File too large");
    if (before === null) {
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, content, { flag: "wx" });
    } else {
      if (read(name) !== before)
        throw Error("File changed on disk. Reopen before saving.");
      const tmp = full + "." + require("node:crypto").randomUUID() + ".tmp";
      fs.writeFileSync(tmp, content, {
        flag: "wx",
        mode: fs.statSync(full).mode,
      });
      try {
        fs.renameSync(tmp, full);
      } finally {
        if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
      }
    }
  }
  return { root, resolve, list, read, write };
}
module.exports = { project };
