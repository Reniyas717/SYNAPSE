const { spawn } = require("node:child_process");
const os = require("node:os"),
  path = require("node:path"),
  fs = require("node:fs");
const { locate } = require("../native.cjs");
function environment(profile) {
  const env = { ...process.env };
  for (const k in env)
    if (
      /^(ELECTRON_|CODEX_|T3_|OPENAI_|ANTHROPIC_|GOOGLE_API_KEY|GEMINI_API_KEY|GROQ_API_KEY|SUPABASE_)/i.test(
        k,
      )
    )
      delete env[k];
  if(profile) env.CODEX_HOME=require("./profiles.cjs").profileHome(profile);
  return env;
}
function invoke(
  name,
  args,
  { profile, input = "", cwd = os.tmpdir(), signal, timeout = 25000, onLine } = {},
) {
  const spec = locate(name);
  if (!spec) throw Error("Install " + name + " to use this account.");
  signal?.throwIfAborted();
  return new Promise((resolve, reject) => {
    const child = spawn(spec.file, [...spec.args, ...args], {
      env: environment(name==="codex" ? profile : undefined),
      cwd,
      windowsHide: true,
      stdio: "pipe",
    });
    let out = "",
      err = "",
      partial = "",
      reason;
    function stop(message) {
      reason = message;
      child.kill();
    }
    const timer = setTimeout(() => stop(name + " timed out."), timeout);
    const abort = () => stop("Agent stopped.");
    signal?.addEventListener("abort", abort, { once: true });
    child.stdin.on("error", () => {});
    child.on("error", () => {
      reason = "Could not start " + name;
    });
    child.stdout.setEncoding("utf8").on("data", (d) => {
      out += d;
      if (out.length > 2000000) return stop("Response too large");
      if (onLine) {
        partial += d;
        const lines = partial.split("\n");
        partial = lines.pop();
        for (const line of lines)
          try {
            onLine(JSON.parse(line), child);
          } catch {}
      }
    });
    child.stderr.setEncoding("utf8").on("data", (d) => {
      err = (err + d).slice(-8000);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      if (reason) return reject(Error(reason));
      resolve({ code, out, err });
    });
    if (onLine) child.stdin.write(input);
    else child.stdin.end(input);
  });
}
function argsFor(name, model, cwd) {
  if (model && !/^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,120}$/.test(model))
    throw Error("Invalid model ID");
  const m = model ? ["--model", model] : [];
  if (name === "codex")
    return [
      "exec",
      "--skip-git-repo-check",
      "--ignore-user-config",
      "--ephemeral",
      "--sandbox",
      "read-only",
      "-c",
      "features.shell_tool=false",
      ...m,
      "-",
    ];
  if (name === "claude")
    return [
      "-p",
      "--no-session-persistence",
      "--strict-mcp-config",
      "--tools",
      "",
      "--output-format",
      "text",
      ...m,
    ];
  if (name !== "gemini") throw Error("Invalid account");
  return [
    ...m,
    "--disable-slash-commands",
    "--input-format",
    "stream-json",
    "--output-format",
    "stream-json",
    "--print=",
  ];
}
async function accountTurn({ provider, model, signal, profile }, messages) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "synapse-turn-"));
  try {
    const input =
      "Act only as a text model. Do not use external tools. Emit one JSON object without markdown. The system message describes the protocol. Tool requests must be JSON for the host to process.\n" +
      JSON.stringify(messages);
    const payload =
      provider === "gemini"
        ? JSON.stringify({
            event: "user",
            message: { content: [{ type: "text", text: input }] },
          }) + "\n"
        : input;
    const { code, out, err } = await invoke(
      provider === "gemini" ? "agy" : provider,
      argsFor(provider, model, dir),
      { profile, input: payload, cwd: dir, signal, timeout: 180000 },
    );
    if (code !== 0) {
      const detail = /quota|rate.limit|usage.limit|capacity/i.test(out + err)
        ? "Check your usage limit or try another model."
        : /sign.in|login|authenticate|credential/i.test(out + err)
          ? "Sign in again from Models."
          : "Check your sign-in and model access.";
      throw Error(provider + " could not complete this turn. " + detail);
    }
    try {
      const raw =
        provider === "gemini"
          ? out
              .trim()
              .split("\n")
              .map((line) => JSON.parse(line))
              .find((e) => e.event === "result")?.result.response
          : out;
      const result = JSON.parse(
        raw
          .trim()
          .replace(/^\x60{3}(?:json)?\s*/i, "")
          .replace(/\s*\x60{3}$/, ""),
      );
      if (result && typeof result === "object" && !Array.isArray(result))
        return result;
    } catch {}
    throw Error("The agent returned an incomplete action. Try a smaller task.");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
module.exports = { invoke, accountTurn, environment, argsFor };
