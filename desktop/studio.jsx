import { Picker } from "./Models";
import { AgentDock, DialogLayer, ExpandButton } from "./Layout";
import Calendar from "./Calendar";
import Native from "./Native";
import { createRoot } from "react-dom/client";
import { useRef, useEffect, useState } from "react";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./studio.css";
import Editor from "./editor/Editor";
import Sidebar from "./Sidebar";
import Settings from "./Settings";
import Study from "./study/Study";
import { Threads, fresh, uid } from "./Threads";
import Arena from "./Arena";
import {
  Swords,
  Files,
  Search,
  GitBranch,
  History,
  Sun,
  Moon,
  FolderOpen,
  Globe,
  ChartNoAxesCombined,
  Settings2,
  PanelRight,
  Command,
  X,
  Ghost,
  SquareTerminal,
} from "lucide-react";
window.MonacoEnvironment = {
  getWorkerUrl: () => new URL("worker.js", location.href).href,
};
const api = window.studio;
const titles = {
  activity: "Commit activity",
  settings: "Accounts and models",
  arena: "Agent Arena",
  study: "Study history",
  diff: "Git changes",
  command: "Review shell command",
  preview: "Local preview",
  palette: "Commands",
};
const views = { Files, Search, Git: GitBranch, History };
function Studio() {
  const [picking, openModels] = useState(false);
  const [native, showNative] = useState(false);
  const [preferred, prefer] = useState(null);
  const editor = useRef(),
    [project, choose] = useState(),
    [active, activate] = useState(null),
    [file, focus] = useState(null);
  const [items, set] = useState([]),
    [id, pick] = useState(),
    [config, settings] = useState({ provider: "local" }),
    [sessions, log] = useState(null);
  const [mode, change] = useState("build"),
    [modal, display] = useState(""),
    [notice, tell] = useState(""),
    [proposal, review] = useState(null);
  const [view, select] = useState("Files"),
    [version, bump] = useState(0),
    [terminal, shell] = useState(false),
    [right, chat] = useState(true);
  const [light, toggle] = useState(localStorage.theme === "light"),
    [diff, details] = useState(""),
    [ghost, challenge] = useState(null),
    [epoch, reset] = useState(0);
  useEffect(() => {
    if (!modal) prefer(null);
  }, [modal]);
  const error = (e) =>
    tell(
      (e.message || String(e)).replace(
        /^Error invoking remote method '[^']+': Error: /,
        "",
      ),
    );
  const refresh = () => bump((x) => x + 1);
  const record = (s) => log((prev) => [s, ...(prev || [])].slice(0, 1000));
  useEffect(() => {
    api.settings().then(settings);
    api.models("codex").catch(() => {});
    api.state().then(log);
    window.addEventListener("unhandledrejection", (e) => error(e.reason));
  }, []);
  useEffect(() => {
    localStorage.theme = document.documentElement.dataset.theme = light
      ? "light"
      : "dark";
  }, [light]);
  useEffect(() => {
    if (sessions) api.persist(project?.root, items, sessions);
  }, [sessions, items, project]);
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => tell(""), 6000);
      return () => clearTimeout(t);
    }
  }, [notice]);
  function clear() {
    focus(null);
    activate(null);
    review(null);
    shell(false);
    reset((n) => n + 1);
    refresh();
  }
  const [recent, recently] = useState([]);
  useEffect(() => {
    api.recent().then(recently);
  }, [project]);
  async function openFolder(recent) {
    if (
      editor.current?.isDirty() &&
      !confirm("Discard unsaved edits and switch folders?")
    )
      return;
    const next = await api.open(typeof recent === "string" ? recent : null);
    if (!next) return;
    const rows = next.threads.length ? next.threads : [fresh()];
    clear();
    choose(next);
    set(rows);
    pick(rows[0].id);
    select("Files");
    display("");
    challenge(null);
  }
  async function open(path, line) {
    try {
      focus({ path, line, content: await api.read(path), nonce: uid() });
    } catch (e) {
      error(e);
    }
  }
  function attach(path) {
    if (ghost) return;
    chat(true);
    set((old) =>
      old.map((t) =>
        t.id === id ? { ...t, pins: [...new Set([...t.pins, path])] } : t,
      ),
    );
  }
  function decide(ok) {
    if (proposal.arena && ok)
      log((old) =>
        old.map((s) =>
          s.id === proposal.arena ? { ...s, edits: s.edits + 1 } : s,
        ),
      );
    if (proposal.sid) {
      if (ok)
        log((old) =>
          old.map((s) =>
            s.id === proposal.sid ? { ...s, edits: s.edits + 1 } : s,
          ),
        );
      set((old) =>
        old.map((t) =>
          t.id !== proposal.thread
            ? t
            : {
                ...t,
                messages: t.messages.map((m) =>
                  m.sid !== proposal.sid
                    ? m
                    : {
                        ...m,
                        edits: m.edits.map((e, i) =>
                          i === proposal.index
                            ? { ...e, decision: ok ? "Applied" : "Declined" }
                            : e,
                        ),
                      },
                ),
              },
        ),
      );
    }
    review(null);
    refresh();
  }
  function finish() {
    record({
      id: uid(),
      mode: "ghost",
      role: "student",
      started: ghost.started,
      ended: Date.now(),
      concepts: [ghost.concept],
      edits: ghost.edits,
    });
    challenge(null);
    display("study");
  }
  useEffect(() => {
    function keys(e) {
      if (document.querySelector("dialog[open]")) return;
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "p") {
        e.preventDefault();
        display("palette");
      }
      if (e.ctrlKey && e.key.toLowerCase() === "o") {
        e.preventDefault();
        openFolder();
      }
    }
    function leave(e) {
      if (
        editor.current?.isDirty() &&
        !confirm("Close and discard unsaved changes?")
      ) {
        e.preventDefault();
        e.returnValue = false;
      }
    }
    window.addEventListener("keydown", keys);
    window.addEventListener("beforeunload", leave);
    return () => {
      window.removeEventListener("keydown", keys);
      window.removeEventListener("beforeunload", leave);
    };
  });
  const actions = {
    "Open folder": openFolder,
    ...Object.fromEntries(
      recent.map((path) => ["Open " + path, () => openFolder(path)]),
    ),
    "Choose default model": () => openModels(true),
    "Provider settings": () => display("settings"),
    "Study history": () => display("study"),
    ...(project
      ? {
          "New file": () => editor.current.openNew(),
          "Search project": () => select("Search"),
          "Toggle terminal": () => shell(!terminal),
          "Show checkpoints": () => select("History"),
          "Open preview": () => display("preview"),
          "New agent thread": () => {
            const row = fresh();
            set([row, ...items]);
            pick(row.id);
            chat(true);
          },
        }
      : {}),
  };
  const icon = (Icon, name, fn, pressed) => (
    <button title={name} aria-label={name} aria-pressed={pressed} onClick={fn}>
      <Icon />
    </button>
  );
  const thread = items.find((row) => row.id === id) || items[0];
  const [filter, query] = useState("");
  return (
    <div className="app">
      <header className="top">
        <div className="logo">
          <svg width="24" height="24" viewBox="0 0 40 40">
            <path
              fill="var(--accent)"
              d="M1 18 16 3h23L24 18zm0 19 15-15h23L24 37z"
            />
          </svg>
          Synapse
        </div>
        <button onClick={openFolder} title="Open folder · Ctrl+O">
          <FolderOpen />
          {project?.name || "Open folder"}
        </button>
        <div className="spacer" />
        {project && (
          <>
            {ghost ? (
              <button className="primary" onClick={finish}>
                <Ghost />
                End solo practice
              </button>
            ) : (
              <select
                aria-label="Mode"
                value={mode}
                onChange={(e) => change(e.target.value)}
              >
                <option value="build">Build</option>
                <option value="learn">Learn</option>
                <option value="research">Research</option>
              </select>
            )}
            {!ghost && icon(Swords, "Agent Arena", () => display("arena"))}
            {icon(Globe, "Preview local app", () => display("preview"))}
            {icon(SquareTerminal, "Terminal", () => shell(!terminal), terminal)}
            {!ghost && icon(PanelRight, "Agents", () => chat(!right), right)}
          </>
        )}
        {icon(Command, "Commands · Ctrl+Shift+P", () => display("palette"))}
        {icon(ChartNoAxesCombined, "Study history", () => display("study"))}
        {icon(light ? Moon : Sun, "Theme", () => toggle(!light))}
        {icon(Settings2, "Settings", () => display("settings"))}
      </header>
      {!project ? (
        <main className="welcome">
          <div>
            <svg viewBox="0 0 400 240" aria-hidden>
              {Array.from({ length: 32 }, (_, i) => (
                <ellipse
                  key={i}
                  cx={200}
                  cy={120}
                  rx={165 - i * 2}
                  ry={26 + i * 1.6}
                  transform={"rotate(" + (i * 3 - 47) + " 200 120)"}
                  stroke="currentColor"
                  fill="none"
                />
              ))}
            </svg>
            <h1>Synapse Studio</h1>
            <p>
              Open a trusted project to edit files, run a shell and work with
              agents.
            </p>
            <button className="primary" onClick={openFolder}>
              <FolderOpen />
              Open project <kbd>Ctrl O</kbd>
            </button>
            <button onClick={() => openModels(true)}>Choose model</button>
            {!!recent.length && (
              <div className="recent">
                <h4>Recent projects</h4>
                {recent.slice(0, 3).map((path) => (
                  <button
                    key={path}
                    title={path}
                    onClick={() => openFolder(path)}
                  >
                    <FolderOpen />
                    {path.split(/[\\/]/).pop()}
                  </button>
                ))}
              </div>
            )}
          </div>
        </main>
      ) : (
        <main className="work">
          <nav>
            {Object.entries(views).map(([v, Icon]) => (
              <button
                key={v}
                title={v}
                aria-label={v}
                aria-pressed={v === view}
                onClick={() => select(view === v ? "" : v)}
              >
                <Icon />
              </button>
            ))}
          </nav>
          {view && (
            <Sidebar
              key={project.root + view}
              {...{
                view,
                active,
                open,
                attach,
                version,
                error,
                refresh,
                review,
              }}
              calendar={() => display("activity")}
              newFile={() => editor.current.openNew()}
              branch={async (op, v) => {
                if (editor.current.isDirty())
                  throw Error("Save your work first");
                await api.git(op, v);
                clear();
              }}
              diff={async (op, v) => {
                try {
                  details((await api.git(op, v)) || "No changes");
                  display("diff");
                } catch (e) {
                  error(e);
                }
              }}
            />
          )}
          <section className="middle">
            {ghost && (
              <div className="banner">
                Solo practice · {ghost.concept} · Implement an example and check
                an edge case.
              </div>
            )}
            <Editor
              ref={editor}
              key={epoch}
              {...{ file, proposal, terminal }}
              onActive={activate}
              onSaved={() => {
                refresh();
                if (ghost) challenge({ ...ghost, edits: ghost.edits + 1 });
              }}
              onTerminal={shell}
              onDecision={decide}
            />
          </section>
          <AgentDock native={native} hidden={!right || !!ghost}>
            <div className="agentSwitcher">
              <button
                aria-pressed={!native}
                onClick={() => {
                  showNative(false);
                  refresh();
                }}
              >
                Studio agents
              </button>
              <button aria-pressed={native} onClick={() => showNative(true)}>
                Native CLI
              </button>
            </div>
            <Native
              key={"native" + project.root + epoch}
              visible={native}
              refresh={refresh}
            />
            <div className="agentBody" hidden={native}>
              <Threads
                key={project.root}
                {...{
                  items,
                  set,
                  id,
                  pick,
                  mode,
                  active,
                  config,
                  review,
                  record,
                  error,
                }}
                settings={(p) => {
                  prefer(p);
                  display("settings");
                }}
                command={(cmd) => {
                  details(cmd);
                  display("command");
                }}
              />
            </div>
          </AgentDock>
        </main>
      )}
      <footer className="status">
        <span>{project?.root || "Local workspace"}</span>
        <div className="spacer" />
        {ghost
          ? "Ghost mode"
          : native && project
            ? "Native CLI"
            : project && thread
              ? "Agent · " +
                (thread.model || thread.provider || config.provider)
              : "Default: " +
                (JSON.parse(localStorage.studioChoice || "{}").provider ||
                  config.provider)}
      </footer>
      {picking && (
        <Picker
          config={config}
          value={JSON.parse(localStorage.studioChoice || "{}")}
          close={() => openModels(false)}
          settings={(p) => {
            openModels(false);
            prefer(p);
            display("settings");
          }}
          choose={(choice) => {
            localStorage.studioChoice = JSON.stringify(choice);
            tell("New threads will use " + (choice.model || "Offline tools"));
          }}
        />
      )}
      {modal && (
        <DialogLayer
          key={modal}
          className="overlay"
          label={titles[modal]}
          close={() => display("")}
        >
          <section className={"sheet " + modal}>
            <div className="sheetTools">
              <h2>{titles[modal]}</h2>
              <ExpandButton />
              <button
                className="close"
                aria-label="Close"
                onClick={() => display("")}
              >
                <X />
              </button>
            </div>
            <div className="sheetContent">
              {notice && (
                <button role="alert" className="error" onClick={() => tell("")}>
                  {notice}
                </button>
              )}
              {modal === "activity" && (
                <Calendar
                  full
                  openCommit={async (hash) => {
                    try {
                      details(await api.git("show", hash));
                      display("diff");
                    } catch (e) {
                      error(e);
                    }
                  }}
                />
              )}
              {modal === "arena" && (
                <Arena
                  settings={(p) => {
                    prefer(p);
                    display("settings");
                  }}
                  {...{ active, config, mode, record, error }}
                  review={(edit) => {
                    review(edit);
                    display("");
                  }}
                />
              )}
              {modal === "settings" && (
                <Settings
                  openModels={() => {
                    display("");
                    openModels(true);
                  }}
                  initial={preferred}
                  config={config}
                  save={async (values) => {
                    try {
                      settings(await api.configure(values));
                      api.models(values.provider, true).catch(error);
                      if (values.defaultAPI)
                        localStorage.removeItem("studioChoice");
                      display("");
                    } catch (e) {
                      error(e);
                    }
                  }}
                />
              )}
              {modal === "study" && (
                <>
                  <Study
                    sessions={sessions || []}
                    onGhost={(concept) => {
                      if (!project) return tell("Open a project first");
                      review(null);
                      challenge({
                        started: Date.now(),
                        edits: 0,
                        concept: concept || "Independent work",
                      });
                      display("");
                    }}
                  />
                </>
              )}
              {modal === "preview" && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await api.preview(e.target.elements.url.value);
                      display("");
                    } catch (e) {
                      error(e);
                    }
                  }}
                >
                  <input
                    name="url"
                    defaultValue="http://localhost:3000"
                    autoFocus
                  />
                  <button className="primary">Open preview</button>
                </form>
              )}
              {modal === "command" && (
                <>
                  <pre>{diff}</pre>
                  <p>
                    Runs with your account permissions in {project.root}. Check
                    the full command first.
                  </p>
                  <button
                    className="primary"
                    onClick={async () => {
                      await api.terminalStart(90, 20);
                      shell(true);
                      display("");
                      await api.terminalWrite(diff + "\r");
                    }}
                  >
                    Run command
                  </button>
                </>
              )}
              {modal === "diff" && (
                <>
                  <pre>{diff}</pre>
                  {!ghost && (
                    <button
                      className="primary"
                      onClick={() => {
                        const row = {
                          ...fresh("mentor"),
                          input:
                            "Explain this Git change and its tradeoffs.\n" +
                            diff.slice(0, 10000),
                        };
                        set([row, ...items]);
                        pick(row.id);
                        chat(true);
                        display("");
                      }}
                    >
                      Draft explanation request
                    </button>
                  )}
                </>
              )}
              {modal === "palette" && (
                <>
                  <input
                    autoFocus
                    placeholder="Find a command"
                    onChange={(e) => query(e.target.value)}
                    value={filter}
                  />
                  {Object.entries(actions)
                    .filter(([v]) =>
                      v.toLowerCase().includes(filter.toLowerCase()),
                    )
                    .map(([v, fn]) => (
                      <button
                        key={v}
                        onClick={() => {
                          display("");
                          query("");
                          fn();
                        }}
                      >
                        {v}
                      </button>
                    ))}
                </>
              )}
            </div>
          </section>
        </DialogLayer>
      )}
      {notice && !modal && (
        <button className="toast" role="alert" onClick={() => tell("")}>
          {notice}
        </button>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<Studio />);
