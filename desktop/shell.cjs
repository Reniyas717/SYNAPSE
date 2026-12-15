module.exports = function shell(send) {
  let term;
  const size = (n) => Math.min(500, Math.max(2, Math.floor(n) || 80));
  function stop() {
    const old = term;
    term = null;
    old?.kill();
  }
  return {
    stop,
    start(cwd, cols, rows) {
      if (term) return;
      const env = { ...process.env, TERM: "xterm-256color" };
      delete env.GROQ_API_KEY;
      const proc = require("node-pty").spawn(
        process.platform === "win32"
          ? "powershell.exe"
          : process.env.SHELL || "/bin/sh",
        process.platform === "win32" ? ["-NoLogo"] : [],
        {
          useConptyDll: process.platform === "win32",
          name: "xterm-256color",
          cwd,
          cols: size(cols),
          rows: size(rows),
          env,
        },
      );
      term = proc;
      proc.onData((data) => {
        if (term === proc) send(data);
      });
      proc.onExit(() => {
        if (term === proc) {
          term = null;
          send("\r\n[Shell closed. Use Restart shell.]\r\n");
        }
      });
    },
    resize: (cols, rows) => term?.resize(size(cols), size(rows)),
    write: (data) => term?.write(data),
  };
};
