module.exports = async function search(project, q) {
  const term = q.trim().toLowerCase(),
    found = [],
    todo = [""];
  if (!term) return [];
  let limit = 3000;
  while (todo.length && limit > 0 && found.length < 100) {
    const dir = todo.shift();
    let list;
    try {
      list = project.list(dir);
    } catch {
      continue;
    }
    for (const file of list) {
      if (--limit < 0 || found.length >= 100) break;
      if (file.dir) {
        todo.push(file.path);
        continue;
      }
      if (/(^\.env|\.lock$|lock.json$|\.map$|\.pem$)/i.test(file.name))
        continue;
      try {
        const lines = project.read(file.path).split("\n");
        const idx = lines.findIndex((l) => l.toLowerCase().includes(term));
        if (idx >= 0)
          found.push({
            path: file.path,
            line: idx + 1,
            text: lines[idx].trim().slice(0, 130),
          });
      } catch {}
      if (limit % 20 === 0)
        await new Promise((resolve) => setImmediate(resolve));
    }
  }
  return found;
};
