"use client";

import { useEffect, useRef, useState } from "react";
import {
  FilePlus2,
  Play,
  RotateCcw,
  Square,
  Terminal,
  Trash2,
} from "lucide-react";
import { challenges } from "./challenges";
import { fileError, languageOf } from "./files";
import { entries, starter } from "./starters";
import { scaffold, templates, type Template } from "./frameworks";
import { draftFor, type Draft, type ImportedFile } from "./draft";
import { evaluate, instrument } from "./harness";
import { localRun } from "./sandbox";
import { compiledRun } from "./judge";
import CodePane from "./CodePane";
import Shell from "./Shell";
import s from "./Workspace.module.css";

type Props = {
  challengeId: string;
  studentId: string;
  initialFile?: ImportedFile;
  onEdit: (code: string) => void;
  onResult: (passed: boolean) => void;
};

export default function Workspace(props: Props) {
  const { challengeId, studentId, initialFile } = props;
  const task = challenges.find((c) => c.id === challengeId) ?? challenges[0];
  const key = "synapse:ide:" + studentId + ":" + task.id;
  const [draft, setDraft] = useState<Draft | null>(null);
  const [notice, setNotice] = useState("");
  const [output, setOutput] = useState("");
  const [shell, setShell] = useState(false);
  const [running, setRunning] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const callbacks = useRef(props);
  useEffect(() => {
    callbacks.current = props;
  });
  const name = initialFile?.name,
    content = initialFile?.content;
  useEffect(() => {
    const loaded = draftFor(
      key,
      task,
      name && content !== undefined ? { name, content } : undefined,
    );
    setDraft(loaded);
    callbacks.current.onEdit(loaded.files[loaded.active]);
    setOutput("");
    setShell(false);
    setRunning(false);
    return () => {
      controller.current?.abort();
      controller.current = null;
    };
  }, [key, task, name, content]);
  if (!draft) return <div className={s.workspace}>Opening editor…</div>;

  const { files, active } = draft;
  const value = files[active],
    language = languageOf(active);
  const test = task.tests.length > 0;
  const project = "package.json" in files;
  const canRun =
    ["python", "java", "c", "cpp", "javascript", "typescript"].includes(
      language,
    ) && !project;
  function update(next: Draft) {
    controller.current?.abort();
    controller.current = null;
    setRunning(false);
    setDraft(next);
    setOutput("");
    callbacks.current.onEdit(next.files[next.active]);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setNotice("");
    } catch {
      setNotice("Browser storage unavailable. Copy your work before leaving.");
    }
  }
  function open(path: string) {
    if (path === active) return;
    update({
      active: path,
      files: path in files ? files : { ...files, [path]: starter(task, path) },
    });
  }
  function add() {
    const path = prompt("New file path", "utils.js")?.trim();
    if (!path) return;
    const error = fileError(path, files);
    if (error) {
      setNotice(error);
      return;
    }
    update({ active: path, files: { ...files, [path]: "" } });
  }
  function remove() {
    if (!confirm("Delete " + active + " from the editor?")) return;
    const next = { ...files };
    delete next[active];
    setShell(false);
    update({ active: Object.keys(next)[0], files: next });
  }
  function start(template: Template) {
    if (
      !confirm(
        "Replace this workspace with a fresh " +
          template +
          " project? Current files will be lost.",
      )
    )
      return;
    const next = scaffold(template);
    setShell(false);
    update({ active: Object.keys(next)[0], files: next });
  }
  async function run() {
    const token = new AbortController();
    controller.current = token;
    setRunning(true);
    setOutput(
      language === "python"
        ? "Loading Python and running… The first download may take a minute."
        : "Running…",
    );
    try {
      const runner = ["c", "cpp", "java"].includes(language)
        ? compiledRun
        : localRun;
      const raw = await runner(
        instrument(value, language, task),
        language,
        token.signal,
      );
      if (controller.current !== token) return;
      const result = evaluate(raw, task);
      setOutput(test ? result.text : raw || "Finished without output.");
      if (test) callbacks.current.onResult(result.passed);
    } catch (error) {
      if (controller.current === token)
        setOutput(error instanceof Error ? error.message : String(error));
    } finally {
      if (controller.current === token) {
        setRunning(false);
        controller.current = null;
      }
    }
  }
  return (
    <section className={s.workspace} aria-label="Code workspace">
      <div className={s.prompt}>{task.description}</div>
      <div className={s.bar}>
        <select
          aria-label="Open a language starter"
          value={Object.values(entries).includes(active) ? active : ""}
          onChange={(e) => open(e.target.value)}
        >
          <option value="" disabled>
            Language
          </option>
          {Object.entries(entries).map(([label, path]) => (
            <option key={path} value={path}>
              {label}
            </option>
          ))}
        </select>
        {!test && (
          <select
            aria-label="Framework starter"
            value=""
            onChange={(e) => start(e.target.value as Template)}
          >
            <option value="" disabled>
              Framework
            </option>
            {templates.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        )}
        <button title="New file" aria-label="New file" onClick={add}>
          <FilePlus2 size={16} />
        </button>
        <button
          title="Delete active file"
          aria-label="Delete active file"
          disabled={Object.keys(files).length < 2}
          onClick={remove}
        >
          <Trash2 size={15} />
        </button>
        <button
          title="Restore starter"
          aria-label="Restore starter"
          disabled={!Object.values(entries).includes(active)}
          onClick={() => {
            if (confirm("Discard changes to " + active + "?"))
              update({
                active,
                files: { ...files, [active]: starter(task, active) },
              });
          }}
        >
          <RotateCcw size={15} />
        </button>
        <button aria-pressed={shell} onClick={() => setShell(!shell)}>
          <Terminal size={15} /> {shell ? "Close shell" : "Terminal"}
        </button>
        {canRun && (
          <button
            className={s.run}
            onClick={running ? () => controller.current?.abort() : run}
          >
            {running ? (
              <Square size={13} />
            ) : (
              <Play size={13} fill="currentColor" />
            )}
            {running ? "Stop" : test ? "Run tests" : "Run file"}
          </button>
        )}
      </div>
      <div className={s.tabs}>
        {Object.keys(files).map((path) => (
          <button
            key={path}
            aria-pressed={path === active}
            onClick={() => open(path)}
          >
            {path}
          </button>
        ))}
      </div>
      {notice && (
        <div role="alert" className={s.prompt}>
          {notice}
        </div>
      )}
      <div className={s.editor}>
        <CodePane
          path={active}
          value={value}
          update={(text) =>
            update({ active, files: { ...files, [active]: text } })
          }
        />
      </div>
      {shell && (
        <div className={s.shell}>
          <Shell files={files} />
        </div>
      )}
      <pre role="status" className={s.output}>
        {output ||
          (project
            ? "Terminal → npm install && npm run dev"
            : !canRun
              ? "Open an executable file or start the Node terminal."
              : test
                ? task.tests.length + " tests ready · runs the current file"
                : "Run the current file, or use Terminal for Node.js projects.")}
      </pre>
    </section>
  );
}
