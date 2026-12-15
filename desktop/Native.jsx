import { useEffect, useRef, useState } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { Plus, X, Columns2 } from "lucide-react";
const api = window.studio;
const labels = {
  codex: "Codex",
  claude: "Claude Code",
  gemini: "Google / Gemini",
};
export function Console({ session, visible, stop }) {
  const { id, name, model } = session;
  const host = useRef(null);
  useEffect(() => {
    const term = new Terminal({
      fontSize: 13,
      fontFamily: "Consolas, monospace",
      scrollback: 6000,
      theme: {
        background: "#101110",
        foreground: "#f2f1ec",
        cursor: "#ffb345",
      },
    });
    const sync = () => {
      const css = getComputedStyle(document.documentElement);
      term.options.theme = {
        background: css.getPropertyValue("--bg").trim(),
        foreground: css.getPropertyValue("--text").trim(),
        cursor: css.getPropertyValue("--accent").trim(),
      };
    };
    sync();
    const theme = new MutationObserver(sync);
    theme.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(host.current);
    function resize() {
      if (host.current?.clientWidth && host.current.clientHeight) fit.fit();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(host.current);
    resize();
    const off = api.onNative((e) => {
      if (e.id !== id) return;
      if (e.data != null) term.write(e.data);
      else term.writeln("\\r\\n[Session ended · " + e.exitCode + "]");
    });
    const input = term.onData((s) => api.cliWrite(id, s));
    const size = term.onResize(({ cols, rows }) =>
      api.cliResize(id, cols, rows),
    );
    (session.login
      ? api.loginStart(id, name, term.cols, term.rows)
      : api.cliStart(id, name, model, term.cols, term.rows)
    ).catch((e) => term.writeln(e.message));
    term.focus();
    return () => {
      observer.disconnect();
      theme.disconnect();
      off();
      input.dispose();
      size.dispose();
      term.dispose();
      api.cliStop(id);
    };
  }, [id]);
  return (
    <section className="cliConsole" hidden={!visible}>
      <div className="bar">
        <b>{labels[name]}</b>
        <div />
        {session.login ? "Sign in" : model || "CLI default"}
        <button aria-label={"Stop " + name} onClick={() => stop(id)}>
          <X />
        </button>
      </div>
      <div ref={host} className="cliHost" />
    </section>
  );
}
export default function Native({ visible, refresh }) {
  const [list, set] = useState([]),
    [current, pick] = useState(null),
    [found, detect] = useState({}),
    [split, divide] = useState(false);
  useEffect(() => {
    api.cliList().then(detect);
  }, []);
  function launch(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget),
      name = form.get("name"),
      model = form.get("model").trim();
    const id = crypto.randomUUID();
    set([...list, { id, name, model }]);
    pick(id);
    divide(false);
  }
  function stop(id) {
    if (!confirm("Stop this agent session?")) return;
    const left = list.filter((c) => c.id !== id);
    set(left);
    pick(left.at(-1)?.id);
    refresh();
  }
  return (
    <section className="native" hidden={!visible}>
      <div className="threadStrip">
        {list.map((c, i) => (
          <button
            key={c.id}
            aria-pressed={c.id === current}
            onClick={() => {
              pick(c.id);
              divide(false);
            }}
          >
            {labels[c.name]} {i + 1}
          </button>
        ))}
        <button
          title="New native session"
          onClick={() => {
            pick(null);
            divide(false);
          }}
        >
          <Plus />
        </button>
        {list.length > 1 && (
          <button
            title="Tile sessions"
            aria-pressed={split}
            onClick={() => {
              pick(list[0].id);
              divide(!split);
            }}
          >
            <Columns2 />
          </button>
        )}
      </div>
      {!current && (
        <form className="cliStart" onSubmit={launch}>
          <h2>Run a coding agent</h2>
          <p>
            Sign in through the official CLI. It can read and change this
            project and run commands using its own permissions. Studio’s
            attachment limits and diff approval do not apply here.
          </p>
          {Object.entries(labels).map(([id, label]) => (
            <label key={id}>
              <input
                type="radio"
                name="name"
                value={id}
                required
                disabled={!found[id]}
              />
              {label}
              <small>{found[id] ? "Installed" : "Not found"}</small>
            </label>
          ))}
          <input
            name="model"
            aria-label="CLI model"
            placeholder="Model ID or alias (optional)"
          />
          <button className="primary" disabled={list.length >= 8}>
            Start session
          </button>
          <p>
            Sessions share the open folder. Avoid simultaneous changes to the
            same files. Switching projects closes running CLIs.
          </p>
        </form>
      )}
      <div hidden={!current} className={split ? "cliGrid split" : "cliGrid"}>
        {list.map((c) => (
          <Console
            key={c.id}
            session={c}
            visible={split || current === c.id}
            stop={stop}
          />
        ))}
      </div>
    </section>
  );
}
