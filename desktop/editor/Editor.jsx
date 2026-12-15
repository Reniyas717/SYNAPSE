import FileIcon from "../FileIcon";
import React, {
  forwardRef,
  useState,
  useImperativeHandle,
  useRef,
  useEffect,
} from "react";
import {
  FilePlus2,
  WrapText,
  Save,
  SquareTerminal,
  X,
  CodeXml,
} from "lucide-react";
import { modelFor } from "./monaco";
import { useTheme } from "./theme";
import Review from "./Review";
import Source from "./Source";
import Terminal from "./Terminal";
import "./editor.css";

const text = (d) => d.model.getValue(undefined, true);
const dirty = (d) => d && (d.base === null || d.base !== text(d));
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
export default forwardRef(function Editor(
  { file, proposal, onDecision, onActive, onSaved, terminal, onTerminal },
  ref,
) {
  useTheme();
  const [wrap, setWrap] = useState(localStorage.wordWrap !== "off");
  function toggleWrap() {
    localStorage.wordWrap = wrap ? "off" : "on";
    setWrap(!wrap);
  }
  const docs = useRef([]),
    busy = useRef(false),
    dialog = useRef(null);
  const [active, select] = useState(null),
    [line, jump] = useState(null);
  const [saving, saveState] = useState(false),
    [error, warn] = useState("");
  const [, refresh] = useState(0),
    [started, start] = useState(terminal);
  const lookup = (path) => docs.current.find((d) => same(d.path, path));

  function publish(d) {
    refresh((n) => n + 1);
    onActive(d ? { path: d.path, content: text(d) } : null);
  }
  function activate(d, number) {
    select(d);
    jump(number ? { number } : null);
    publish(d);
  }
  function open(f, force = false) {
    let d = lookup(f.path);
    if (!d) {
      d = { path: f.path, model: modelFor(f.path, f.content), base: f.content };
      docs.current.push(d);
    } else if (force || !dirty(d)) {
      if (text(d) !== f.content) d.model.setValue(f.content ?? "");
      d.base = f.content;
    }
    warn("");
    activate(d, f.line);
  }
  useEffect(() => {
    if (file?.path) open(file);
  }, [file?.nonce, file?.path]);
  useEffect(
    () => () => {
      docs.current.forEach((d) => d.model.dispose());
      docs.current = [];
    },
    [],
  );
  useEffect(() => {
    if (terminal) start(true);
  }, [terminal]);
  function close(d) {
    if (saving || proposal) return;
    if (dirty(d) && !confirm("Discard unsaved changes to " + d.path + "?"))
      return;
    const index = docs.current.indexOf(d);
    docs.current.splice(index, 1);
    if (active === d)
      activate(docs.current[index] || docs.current.at(-1) || null);
    else refresh((n) => n + 1);
    setTimeout(() => d.model.dispose(), 0);
  }
  async function commit(path, content, original, done) {
    if (busy.current) return;
    busy.current = true;
    saveState(true);
    warn("");
    try {
      await window.studio.write(path, content, original);
      done();
      onSaved();
    } catch (err) {
      warn(err.message || String(err));
    } finally {
      busy.current = false;
      saveState(false);
    }
  }
  function save() {
    if (!active || !dirty(active) || proposal) return;
    const snapshot = text(active);
    return commit(active.path, snapshot, active.base, () => {
      active.base = snapshot;
      refresh((n) => n + 1);
    });
  }
  function apply() {
    const { path, before, after } = proposal;
    if (dirty(lookup(path))) return;
    return commit(path, after, before, () => {
      open({ path, content: after }, true);
      onDecision(true);
    });
  }
  function openNew() {
    if (!proposal) dialog.current?.showModal();
  }
  function create(event) {
    event.preventDefault();
    const input = event.currentTarget.elements.filename;
    const path = input.value.trim().replaceAll("\\", "/");
    if (
      !path ||
      /[:*?"<>|]/.test(path) ||
      path
        .split("/")
        .some(
          (part) => !part || part === "." || part === ".." || part === ".git",
        ) ||
      lookup(path)
    ) {
      input.setCustomValidity("Enter a valid, unopened project-relative path.");
      input.reportValidity();
      return;
    }
    open({ path, content: null });
    dialog.current.close();
  }
  useImperativeHandle(ref, () => ({
    openNew,
    save,
    isDirty: (path) =>
      path ? !!dirty(lookup(path)) : docs.current.some(dirty),
    reload: (f) => open(f, true),
  }));
  useEffect(() => {
    function keys(e) {
      if (
        e.altKey &&
        !e.ctrlKey &&
        e.key.toLowerCase() === "z" &&
        !proposal &&
        active &&
        e.target.closest?.(".se-root") &&
        !e.target.closest("dialog,.se-shell")
      ) {
        e.preventDefault();
        toggleWrap();
        return;
      }
      if (
        (!e.ctrlKey && !e.metaKey) ||
        e.altKey ||
        document.querySelector("dialog[open]")
      )
        return;
      if (e.key === "Tab" && docs.current.length && !proposal) {
        e.preventDefault();
        e.stopPropagation();
        const all = docs.current;
        activate(
          all[
            (all.indexOf(active) + (e.shiftKey ? -1 : 1) + all.length) %
              all.length
          ],
        );
        return;
      }
      if (e.shiftKey) return;
      const key = e.key.toLowerCase();
      if (!["s", "n", "w", "`"].includes(key)) return;
      e.preventDefault();
      e.stopPropagation();
      if (key === "s") save();
      if (key === "n") openNew();
      if (key === "w" && active) close(active);
      if (key === "`") onTerminal(!terminal);
    }
    window.addEventListener("keydown", keys, true);
    return () => window.removeEventListener("keydown", keys, true);
  });
  return (
    <div className="se-root">
      <dialog
        className="se-dialog"
        ref={dialog}
        onClose={() => {
          dialog.current.querySelector("form").reset();
          dialog.current.querySelector("input").setCustomValidity("");
        }}
      >
        <form onSubmit={create}>
          <h3>New file</h3>
          <label>
            Path from the project root
            <input
              name="filename"
              autoFocus
              required
              placeholder="src/example.js"
              onInput={(e) => e.target.setCustomValidity("")}
            />
          </label>
          <footer>
            <button type="button" onClick={() => dialog.current.close()}>
              Cancel
            </button>
            <button className="se-primary">Create tab</button>
          </footer>
        </form>
      </dialog>
      <div className="se-row">
        <div className="se-tabs">
          {docs.current.map((d) => (
            <div key={d.path} data-active={active === d && !proposal}>
              <button
                title={d.path}
                disabled={!!proposal}
                onClick={() => activate(d)}
                ref={(el) => {
                  if (el && active === d)
                    el.scrollIntoView({ block: "nearest", inline: "nearest" });
                }}
              >
                <FileIcon path={d.path} />
                <span>{d.path.split("/").at(-1)}</span>
                {dirty(d) && <i aria-label="Unsaved" />}
              </button>
              <button
                disabled={!!proposal || saving}
                aria-label={"Close " + d.path}
                onClick={() => close(d)}
              >
                <X />
              </button>
            </div>
          ))}
        </div>
        <button
          aria-label="New file"
          title="New file (Ctrl+N)"
          disabled={!!proposal}
          onClick={openNew}
        >
          <FilePlus2 />
        </button>
        <button
          aria-label="Save file"
          title="Save (Ctrl+S)"
          disabled={!dirty(active) || !!proposal || saving}
          onClick={save}
        >
          <Save />
        </button>
        <button
          aria-pressed={wrap}
          aria-label="Word wrap"
          title="Word wrap (Alt+Z)"
          disabled={!!proposal}
          onClick={toggleWrap}
        >
          <WrapText />
        </button>
        <button
          aria-pressed={terminal}
          aria-label="Toggle terminal"
          title="Toggle terminal (Ctrl+`)"
          onClick={() => onTerminal(!terminal)}
        >
          <SquareTerminal />
        </button>
      </div>
      {error && (
        <div className="se-error" role="alert">
          {error}
          <button aria-label="Dismiss error" onClick={() => warn("")}>
            <X />
          </button>
        </div>
      )}
      {proposal ? (
        <Review
          proposal={proposal}
          accept={apply}
          reject={() => {
            warn("");
            onDecision(false);
          }}
          busy={saving}
          dirty={dirty(lookup(proposal.path))}
        />
      ) : active ? (
        <Source wrap={wrap} doc={active} line={line} changed={publish} />
      ) : (
        <div className="se-empty">
          <CodeXml size={36} strokeWidth={1.35} />
          <h2>Open a file to start</h2>
          <p>Choose a file in the explorer or create a new one.</p>
          <button onClick={openNew}>
            <FilePlus2 /> New file <kbd>Ctrl N</kbd>
          </button>
          <button onClick={() => onTerminal(!terminal)}>
            <SquareTerminal /> {terminal ? "Hide" : "Open"} terminal{" "}
            <kbd>Ctrl `</kbd>
          </button>
        </div>
      )}
      {(started || terminal) && (
        <Terminal visible={terminal} hide={() => onTerminal(false)} />
      )}
    </div>
  );
});
