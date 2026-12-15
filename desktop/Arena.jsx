import { useState } from "react";
import { uid } from "./Threads";
const api = window.studio;
export default function Arena({ active, config, mode, review, error, record }) {
  const [rows, set] = useState([]),
    [busy, wait] = useState(false);
  const patch = (id, value) =>
    set((old) => old.map((r) => (r.id === id ? { ...r, ...value } : r)));
  async function compare(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const list = ["a", "b"].map((key) => ({
      id: uid(),
      model: form.get(key),
      started: Date.now(),
    }));
    set(list);
    wait(true);
    await Promise.all(
      list.map(async (r) => {
        try {
          const out = await api.run({
            id: r.id,
            model: r.model,
            role: "builder",
            mode,
            prompt: form.get("task"),
            files: [active],
            history: [],
          });
          const ended = Date.now();
          patch(r.id, { ...out, elapsed: ended - r.started });
          record({
            id: r.id,
            started: r.started,
            ended,
            role: "builder",
            mode,
            concepts: out.concepts,
            edits: 0,
          });
        } catch (e) {
          patch(r.id, { reply: e.message });
        }
      }),
    );
    wait(false);
  }
  async function test(r) {
    if (
      !confirm(
        "Run node --test in a separate Git worktree with this entire patch? Tests run with your account permissions. Only continue after reviewing every file.",
      )
    )
      return;
    patch(r.id, { running: true });
    try {
      const cwd = r.cwd || (await api.arenaStage(r.edits));
      patch(r.id, { cwd });
      patch(r.id, { result: await api.arenaTest(cwd) });
    } catch (e) {
      error(e);
    } finally {
      patch(r.id, { running: false });
    }
  }
  if (!active) return <p>Open a file to compare two approaches.</p>;
  if (config.provider === "local")
    return <p>Choose Groq or Ollama in Settings to compare two model IDs.</p>;
  return (
    <>
      <h2>Agent Arena</h2>
      <p>
        Send the same file ({active.path}) and task to two models on{" "}
        {config.provider}. Test each proposed patch in a separate worktree. Your
        project stays unchanged until you apply an edit.
      </p>
      <form onSubmit={compare}>
        <input
          name="a"
          required
          placeholder="First model ID"
          defaultValue={config.model}
        />
        <input name="b" required placeholder="Second model ID" />
        <textarea name="task" required placeholder="Describe the change" />
        <button
          className="primary"
          disabled={busy || rows.some((r) => r.running)}
        >
          Compare
        </button>
      </form>
      <div className="pair">
        {rows.map((r) => (
          <section key={r.id}>
            <h3>{r.model}</h3>
            <p>
              {r.elapsed != null
                ? r.elapsed + " ms · " + r.edits.length + " files"
                : ""}
            </p>
            <div className="copy">{r.reply || "Working…"}</div>
            {r.edits?.map((edit) => (
              <details key={edit.path}>
                <summary>{edit.path}</summary>
                <pre>{edit.after}</pre>
                <button
                  className="outline"
                  onClick={() => review({ ...edit, arena: r.id })}
                >
                  Review in editor
                </button>
              </details>
            ))}
            {!!r.edits?.length && (
              <button
                className="outline"
                disabled={r.running}
                onClick={() => test(r)}
              >
                {r.running ? "Testing…" : "Test patch in worktree"}
              </button>
            )}
            {r.cwd && <p>{r.cwd}</p>}
            {r.result && (
              <pre>
                {r.result.elapsed} ms · exit{" "}
                {r.result.success ? "success" : "failure"}
                {"\n"}
                {r.result.output.slice(-3000)}
              </pre>
            )}
          </section>
        ))}
      </div>
      <p>
        Worktrees are retained for inspection. Dependency installs are manual.
        Remove finished worktrees with Git after preserving any wanted changes.
      </p>
    </>
  );
}
