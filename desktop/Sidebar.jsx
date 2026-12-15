import Calendar from "./Calendar";
import FileIcon from "./FileIcon";
import { useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  FilePlus2,
  RefreshCcw,
  Paperclip,
} from "lucide-react";
const api = window.studio;
function Tree({ dir = "", level = 0, ctx }) {
  const [list, set] = useState([]),
    [expanded, toggle] = useState({});
  useEffect(() => {
    api.list(dir).then(set).catch(ctx.error);
  }, [dir, ctx.version]);
  return list.map((f) => (
    <div key={f.path}>
      <div
        className={"row " + (ctx.active?.path === f.path ? "selected" : "")}
        style={{ paddingLeft: 8 + level * 13 }}
      >
        <button
          title={f.path}
          onClick={() =>
            f.dir
              ? toggle({ ...expanded, [f.path]: !expanded[f.path] })
              : ctx.open(f.path)
          }
        >
          {f.dir && (expanded[f.path] ? <ChevronDown /> : <ChevronRight />)}
          <FileIcon path={f.path} folder={f.dir} expanded={expanded[f.path]} />
          <span>{f.name}</span>
        </button>
        {!f.dir && (
          <button
            className="pin"
            title={"Attach " + f.path}
            onClick={() => ctx.attach(f.path)}
          >
            <Paperclip />
          </button>
        )}
      </div>
      {f.dir && expanded[f.path] && (
        <Tree dir={f.path} level={level + 1} ctx={ctx} />
      )}
    </div>
  ));
}
function Find({ ctx }) {
  const [results, set] = useState([]),
    [busy, wait] = useState(false);
  return (
    <>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          wait(true);
          try {
            set(await api.search(e.target.elements.query.value));
          } catch (e) {
            ctx.error(e);
          } finally {
            wait(false);
          }
        }}
      >
        <input
          autoFocus
          required
          name="query"
          placeholder="Search text, then Enter"
        />
      </form>
      <p>{busy ? "Searching…" : results.length + " matching files"}</p>
      {results.map((f) => (
        <button
          className="result"
          key={f.path}
          onClick={() => ctx.open(f.path, f.line)}
        >
          <FileIcon path={f.path} /> {f.path} · {f.line}
          <small>{f.text}</small>
        </button>
      ))}
    </>
  );
}
function Git({ ctx }) {
  const [list, set] = useState([]),
    [status, show] = useState(""),
    [branches, update] = useState([]);
  useEffect(() => {
    let active = true;
    api
      .git("status")
      .then(async (status) => {
        if (!active) return;
        show(status);
        const [history, branches] = await Promise.all([
          api.git("history").catch(() => ""),
          api.git("branches"),
        ]);
        if (!active) return;
        set(history.trim().split("\n").filter(Boolean));
        update(branches.trim().split("\n").filter(Boolean));
      })
      .catch(() => {
        if (active) show(null);
      });
    return () => {
      active = false;
    };
  }, [ctx.version]);
  async function change(op, value) {
    if (!value || !confirm("Switch to " + value + " and reload the workspace?"))
      return;
    try {
      await ctx.branch(op, value);
    } catch (e) {
      ctx.error(e);
    }
  }
  return (
    <>
      {status === null ? (
        <p>Open a Git repository to see commit activity.</p>
      ) : (
        status && (
          <>
            <Calendar key={ctx.version} expand={ctx.calendar} />
            <pre className="gitStatus">{status}</pre>
            <button className="outline" onClick={() => ctx.diff("diff")}>
              Working tree diff
            </button>
            <h4>Branches</h4>
            {branches.map((b) => (
              <button
                className="result"
                key={b}
                onClick={() => change("switch", b)}
              >
                {b}
              </button>
            ))}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                change("create", e.target.elements.branch.value);
              }}
            >
              <input name="branch" placeholder="New branch + Enter" />
            </form>
            <h4>Recent commits</h4>
            {!list.length && <p>No commits on this branch.</p>}
            {list.map((l) => (
              <button
                className="result"
                key={l}
                onClick={() => ctx.diff("show", l.split(" ")[0])}
              >
                {l}
              </button>
            ))}
          </>
        )
      )}
    </>
  );
}
function Saves({ ctx }) {
  const [items, set] = useState([]);
  useEffect(() => {
    api.checkpoints().then(set).catch(ctx.error);
  }, [ctx.version]);
  return (
    <>
      <p>Review a previous version before restoring it.</p>
      {items.map((i) => (
        <button
          className="result"
          key={i.id}
          onClick={() => api.snapshot(i.id).then(ctx.review).catch(ctx.error)}
        >
          <FileIcon path={i.path} /> {i.path}
          <small>{new Date(i.created).toLocaleString()}</small>
        </button>
      ))}
    </>
  );
}
export default function Sidebar(ctx) {
  return (
    <aside className="side">
      <div className="bar">
        <b>{ctx.view}</b>
        <div />
        {ctx.view === "Files" && (
          <button title="New file" onClick={ctx.newFile}>
            <FilePlus2 />
          </button>
        )}
        <button title="Refresh" onClick={ctx.refresh}>
          <RefreshCcw />
        </button>
      </div>
      <div className="tree">
        {ctx.view === "Files" ? (
          <Tree ctx={ctx} />
        ) : ctx.view === "Search" ? (
          <Find ctx={ctx} />
        ) : ctx.view === "Git" ? (
          <Git ctx={ctx} />
        ) : (
          <Saves ctx={ctx} />
        )}
      </div>
    </aside>
  );
}
