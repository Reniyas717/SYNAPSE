const {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
  safeStorage,
} = require("electron");
const path = require("node:path"),
  fs = require("node:fs");
const { project } = require("./files.cjs");
const { run } = require("./engine/index.cjs");
const jobs = new Map();
let win, workspace, terminal, db;
const here = () => {
  if (!workspace) throw Error("Open a project folder first");
  return workspace;
};
const send = (tag, data) => {
  if (win && !win.isDestroyed()) win.webContents.send(tag, data);
};
const action = (name, fn) =>
  ipcMain.handle("studio:" + name, (event, ...args) => {
    if (
      event.sender !== win.webContents ||
      event.senderFrame !== win.webContents.mainFrame
    )
      throw Error("Untrusted frame");
    return fn(...args);
  });
const native = require("./native.cjs").manager(
  (data) => send("Native", data),
  !app.isPackaged && process.argv.includes("--smoke"),
);
function reset() {
  native.reset();
  terminal.stop();
  for (const job of jobs.values()) job.abort();
  jobs.clear();
}
function attach(root) {
  const next = project(root);
  if (!fs.statSync(next.root).isDirectory())
    throw Error("This project folder is unavailable");
  reset();
  workspace = next;
  db.set(
    "recent",
    [next.root, ...db.get("recent", []).filter((f) => f !== next.root)].slice(
      0,
      8,
    ),
  );
  return {
    root: workspace.root,
    name: path.basename(workspace.root),
    threads: db.get("threads:" + workspace.root, []),
  };
}
function bind() {
  action("cliList", native.available);
  action("loginStart", (id, name, cols, rows) =>
    native.start(
      fs.mkdtempSync(path.join(app.getPath("temp"), "synapse-signin-")),
      id,
      name,
      "",
      cols,
      rows,
      true,
    ),
  );
  action("cliStart", (...args) => native.start(here().root, ...args));
  action("cliStop", native.stop);
  action("cliWrite", native.write);
  action("cliResize", native.resize);
  const providers = require("./providers.cjs")(db, safeStorage);
  action("recent", () => db.get("recent", []));
  action("open", async (recent) => {
    if (typeof recent === "string" && db.get("recent", []).includes(recent))
      return attach(recent);
    const { filePaths } = await dialog.showOpenDialog(win, {
      properties: ["openDirectory"],
      title: "Select a trusted project folder",
    });
    return filePaths[0] ? attach(filePaths[0]) : null;
  });
  action("list", (dir) => here().list(dir));
  action("read", (file) => here().read(file));
  action("write", (file, content, before) => {
    const p = here();
    p.write(file, content, before);
    if (before !== null && before !== content)
      db.remember(p.root, file, before, content);
  });
  action("checkpoints", () => db.checkpoints(here().root));
  action("snapshot", (id) => db.snapshot(here().root, id));
  action("arenaStage", (edits) => require("./arena.cjs").stage(here(), edits));
  action("arenaTest", (cwd) => require("./arena.cjs").test(here(), cwd));
  action("search", (q) => require("./search.cjs")(here(), q));
  action("git", (...args) => require("./git.cjs")(here().root, ...args));
  action("usage", require("./engine/usage.cjs").usage());
  action("models", require("./engine/models.cjs").directory(providers));
  const withNames = (settings) => ({
    ...settings,
    profileNames: require("./engine/profiles.cjs").profileNames(),
  });
  action("settings", () => withNames(providers.settings()));
  action("configure", (values) => withNames(providers.configure(values)));
  action("cloud", () => ({
    url: providers.settings().url || process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    key:
      providers.settings().publicKey ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      "",
  }));
  action("state", () => db.get("sessions", []));
  action("persist", (root, threads, sessions) => {
    if (root && root === workspace?.root) db.set("threads:" + root, threads);
    db.set("sessions", sessions);
  });
  action("terminalStart", (cols, rows) =>
    terminal.start(here().root, cols, rows),
  );
  action("terminalWrite", terminal.write);
  action("terminalResize", terminal.resize);
  action("terminalStop", terminal.stop);
  action("cancel", (id) => jobs.get(id)?.abort());
  action(
    "run",
    async ({
      id,
      role,
      prompt,
      mode,
      files,
      history,
      model,
      provider,
      profile,
      via,
    }) => {
      const p = here();
      if (jobs.has(id)) throw Error("Thread is busy");
      const controller = new AbortController();
      jobs.set(id, controller);
      try {
        const config = providers.settings();
        provider ??= config.provider;
        const apiKey = via === "account" ? undefined : providers.key(provider);
        const result = await run(
          {
            role,
            prompt,
            mode,
            files,
            history,
            provider,
            profile,
            via,
            model: model || (via === "account" ? "" : config.models[provider]),
            apiKey,
            signal: controller.signal,
          },
          (text) => send("Activity", { id, text }),
        );
        controller.signal.throwIfAborted();
        result.edits = result.edits.map(({ path: name, content }) => {
          const full = p.resolve(name, true);
          const original = files.find((f) => f.path === name);
          if (!original && fs.existsSync(full))
            throw Error("Attach " + name + " before proposing changes to it.");
          return {
            path: name,
            before: original?.content ?? null,
            after: content,
          };
        });
        return result;
      } finally {
        jobs.delete(id);
      }
    },
  );
  action("preview", (address) => {
    const url = new URL(address);
    if (
      url.protocol !== "http:" ||
      !["localhost", "127.0.0.1"].includes(url.hostname)
    )
      throw Error("Use a local HTTP development URL");
    const child = new BrowserWindow({
      parent: win,
      width: 1100,
      height: 800,
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        partition: "preview",
      },
    });
    child.webContents.session.setPermissionRequestHandler(
      (wc, permission, callback) => callback(false),
    );
    child.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    child.webContents.on("will-navigate", (ev, next) => {
      if (new URL(next).origin !== url.origin) ev.preventDefault();
    });
    return child.loadURL(url.href);
  });
}
app.setName("Synapse Studio");
const smoke = !app.isPackaged && process.argv.includes("--smoke");
if (smoke)
  app.setPath(
    "userData",
    fs.mkdtempSync(path.join(app.getPath("temp"), "synapse-test-")),
  );
app
  .whenReady()
  .then(async () => {
    if (!app.isPackaged && fs.existsSync(".env.local"))
      process.loadEnvFile(".env.local");
    db = require("./store.cjs")(
      path.join(app.getPath("userData"), "studio.db"),
    );
    terminal = require("./shell.cjs")((data) => send("Terminal", data));
    bind();
    win = new BrowserWindow({
      width: 1480,
      height: 940,
      minWidth: 1000,
      minHeight: 640,
      show: !smoke,
      backgroundColor: "#101110",
      autoHideMenuBar: true,
      webPreferences: {
        backgroundThrottling: !smoke,
        preload: path.join(__dirname, "preload.cjs"),
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
      },
    });
    if (app.isPackaged) {
      win.on("page-title-updated", (event) => event.preventDefault());
      win.setTitle("Synapse Studio " + app.getVersion());
    }
    win.removeMenu();
    win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    win.webContents.on("will-navigate", (e) => e.preventDefault());
    win.webContents.on("render-process-gone", reset);
    win.on("closed", () => {
      reset();
      app.quit();
    });
    await win.loadFile(path.join(__dirname, "dist/index.html"));
    if (smoke) await require("./smoke.cjs")({ win, app, attach, dialog });
  })
  .catch((e) => {
    console.error(e);
    app.exit(1);
  });
