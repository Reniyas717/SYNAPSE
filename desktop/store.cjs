const { DatabaseSync } = require("node:sqlite");
module.exports = function store(name) {
  const db = new DatabaseSync(name);
  db.exec(
    "CREATE TABLE IF NOT EXISTS state (key TEXT PRIMARY KEY, value TEXT NOT NULL); CREATE TABLE IF NOT EXISTS saves (id INTEGER PRIMARY KEY,root TEXT,path TEXT,original TEXT,updated TEXT,created INTEGER)",
  );
  return {
    get: (key, fallback) =>
      JSON.parse(
        db.prepare("SELECT value FROM state WHERE key=?").get(key)?.value ??
          JSON.stringify(fallback),
      ),
    set: (key, value) =>
      db
        .prepare("INSERT OR REPLACE INTO state VALUES(?,?)")
        .run(key, JSON.stringify(value)),
    remember: (root, path, original, updated) =>
      db
        .prepare(
          "INSERT INTO saves(root,path,original,updated,created) VALUES (?,?,?,?,?)",
        )
        .run(root, path, original, updated, Date.now()),
    checkpoints: (root) =>
      db
        .prepare(
          "SELECT id,path,created FROM saves WHERE root=? ORDER BY id DESC LIMIT 60",
        )
        .all(root),
    snapshot: (root, id) =>
      db
        .prepare(
          "SELECT path,original AS after,updated AS before FROM saves WHERE root=? AND id=?",
        )
        .get(root, id),
  };
};
