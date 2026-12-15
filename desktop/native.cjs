const path = require("node:path"),
  fs = require("node:fs"),
  os = require("node:os");
const tools = ["codex", "claude", "gemini"];
function locate(name, env = process.env) {
  if (![...tools, "agy"].includes(name)) throw Error("Unknown CLI");
  const win = process.platform === "win32";
  const dirs = [
    ...(env.PATH || "").split(path.delimiter),
    path.join(os.homedir(), ".local", "bin"),
  ].filter((x) => path.isAbsolute(x));
  const roots = [
    ...(env.LOCALAPPDATA
      ? [path.join(env.LOCALAPPDATA, "SynapseStudio", "tools", "node_modules")]
      : []),
    ...dirs.map((d) => path.join(d, "node_modules")),
  ];
  const binary = (exe) =>
    dirs
      .map((d) => path.join(d, exe + (win ? ".exe" : "")))
      .find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
  const direct = binary(name);
  if (direct) return { file: direct, args: [] };
  if (name === "agy") return null;
  for (const root of roots) {
    const vendor = path.join(
      root,
      "@openai",
      "codex-win32-x64",
      "vendor",
      "x86_64-pc-windows-msvc",
    );
    const file = path.join(
      root,
      "@anthropic-ai",
      "claude-code",
      "bin",
      "claude.exe",
    );
    if (name === "claude" && win && fs.existsSync(file))
      return { file, args: [] };
    if (
      name === "codex" &&
      win &&
      fs.existsSync(path.join(vendor, "bin", "codex.exe"))
    )
      return {
        file: path.join(vendor, "bin", "codex.exe"),
        args: [],
        extra: path.join(vendor, "codex-path"),
      };
    const script = path.join(
      root,
      {
        gemini: "@google/gemini-cli/bundle/gemini.js",
        codex: "@openai/codex/bin/codex.js",
        claude: "@anthropic-ai/claude-code/cli.js",
      }[name],
    );
    if (fs.existsSync(script) && binary("node"))
      return { file: binary("node"), args: [script] };
  }
  return null;
}
function manager(send, versionOnly = false) {
  const running = new Map();
  const dimensions = (n) => Math.max(2, Math.min(500, Number(n) | 0));
  function stop(id) {
    const p = running.get(id);
    running.delete(id);
    p?.kill();
  }
  return {
    available: () =>
      Object.fromEntries(
        tools.map((t) => [
          t,
          !!locate(t) || (t === "gemini" && !!locate("agy")),
        ]),
      ),
    start(cwd, id, name, model, cols, rows, login = false) {
      if (running.has(id)) return;
      if (!/^[a-f0-9-]{36}$/.test(id) || running.size >= 8)
        throw Error("Use a fresh session or close an existing CLI.");
      const spec =
        name === "gemini" ? locate("agy") || locate(name) : locate(name);
      if (!spec) throw Error("Install " + name + " and reopen Studio.");
      if (model && !/^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,120}$/.test(model))
        throw Error("Enter a model ID without flags.");
      const env = {
        ...process.env,
        TERM: "xterm-256color",
        COLORTERM: "truecolor",
      };
      for (const key of Object.keys(env))
        if (
          /^(ELECTRON_|CODEX_|T3_|GROQ_API_KEY|SUPABASE_|OPENAI_API_KEY|ANTHROPIC_API_KEY|GEMINI_API_KEY|GOOGLE_API_KEY)/i.test(
            key,
          )
        )
          delete env[key];
      if (spec.extra) {
        const key =
          Object.keys(env).find((k) => k.toLowerCase() === "path") || "PATH";
        env[key] = spec.extra + path.delimiter + (env[key] || "");
      }
      const p = require("node-pty").spawn(
        spec.file,
        [
          ...spec.args,
          ...(versionOnly
            ? ["--version"]
            : login
              ? {
                  codex: ["login"],
                  claude: ["auth", "login"],
                  gemini: ["login"],
                }[name]
              : model
                ? ["--model", model]
                : []),
        ],
        {
          cwd,
          env,
          name: "xterm-256color",
          useConptyDll: process.platform === "win32",
          cols: dimensions(cols),
          rows: dimensions(rows),
        },
      );
      running.set(id, p);
      p.onData((data) => {
        if (running.get(id) === p) send({ id, data });
      });
      p.onExit(({ exitCode }) => {
        if (running.get(id) === p) {
          running.delete(id);
          send({ id, exitCode });
        }
      });
    },
    write: (id, text) => running.get(id)?.write(text),
    resize: (id, x, y) => running.get(id)?.resize(dimensions(x), dimensions(y)),
    stop,
    reset: () => [...running.keys()].forEach(stop),
  };
}
module.exports = { manager, locate, tools };
