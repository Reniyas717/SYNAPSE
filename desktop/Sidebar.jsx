import CommitGraph from "./CommitGraph";
import { GitBranch, GitCompare } from "lucide-react";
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
  const [status, show] = useState(""),
    [branches, update] = useState([]);
  useEffect(() => {
    let active = true;
    api
      .git("status")
      .then(async (status) => {
        if (!active) return;
        show(status);
        const branches = await api.git("branches");
        if (!active) return;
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
            <div className="gitActions">
              <details>
                <summary title={status.split("\n")[0]}>
                  <GitBranch />
                  <span>
                    {status.split("\n")[0].replace(/^## /, "").split("...")[0]}
                  </span>
                </summary>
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
              </details>
              <button
                title="Working tree diff"
                onClick={() => ctx.diff("diff")}
              >
                <GitCompare />
                Changes {status.trim().split("\n").length - 1}
              </button>
            </div>
            {status.trim().split("\n").length > 1 && (
              <details className="gitFiles">
                <summary>Changed files</summary>
                <pre>{status.split("\n").slice(1).join("\n")}</pre>
              </details>
            )}
            <CommitGraph key={"graph-" + ctx.version} diff={ctx.diff} />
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
    <aside className={ctx.view === "Git" ? "side gitSide" : "side"}>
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
