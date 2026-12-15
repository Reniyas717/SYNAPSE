import FileIcon from "./FileIcon";
import ModelButton from "./Models";
import catalog from "./engine/catalog.cjs";
import Answer from "./Answer";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  ChevronDown,
  Plus,
  Paperclip,
  SlidersHorizontal,
  X,
  Square,
  MessagesSquare,
  GitCompare,
  Check,
  Terminal,
  Trash2,
} from "lucide-react";
const api = window.studio;
export const uid = () => crypto.randomUUID();
export const fresh = (role = "builder") => ({
  id: uid(),
  role,
  messages: [],
  pins: [],
  input: "",
  model: "",
  ...JSON.parse(localStorage.studioChoice || "{}"),
});
const roles = [
  "builder",
  "architect",
  "debugger",
  "reviewer",
  "tester",
  "mentor",
  "examiner",
  "researcher",
];
export function Threads({
  items,
  set,
  id,
  pick,
  mode,
  active,
  config,
  settings,
  review,
  command,
  record,
}) {
  const [busy, update] = useState({}),
    [projects, show] = useState(false);
  const scroll = useRef(null);
  const t = items.find((v) => v.id === id) || items[0];
  const provider = t?.provider || config.provider;
  const via = t?.via || (provider === "local" ? "local" : "api");
  const info = catalog[provider];
  const patch = (key, fn) =>
    set((prev) => prev.map((v) => (v.id === key ? { ...v, ...fn(v) } : v)));
  const change = (next) => patch(t.id, () => next);
  useEffect(
    () =>
      api.onActivity(({ id, text }) => update((o) => ({ ...o, [id]: text }))),
    [],
  );
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [t?.messages, id, busy]);
  useEffect(() => {
    scroll.current?.previousElementSibling
      ?.querySelector('[aria-pressed="true"]')
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [id]);
  function create(role = "builder") {
    const row = fresh(role);
    set((prev) => [row, ...prev]);
    pick(row.id);
    show(false);
  }
  async function send(prompt = t.input) {
    if (!prompt.trim() || busy[t.id]) return;
    if (
      info.env &&
      t.consent !== provider + via + (t.profile || "") &&
      !confirm(
        "Send this conversation and its attached source files to " +
          info.name +
          (t.profile
            ? " (" +
              (config.profileNames?.[t.profile] || "Account unavailable") +
              ")"
            : "") +
          "? This choice applies to this thread.",
      )
    )
      return;
    const started = Date.now(),
      sid = uid();
    update((o) => ({ ...o, [t.id]: "Preparing context" }));
    const history = t.messages
      .filter((m) => !m.error)
      .map(({ role, content }) => ({ role, content }));
    change({
      provider,
      consent: provider + via + (t.profile || ""),
      messages: [...t.messages, { role: "user", content: prompt }],
      input: "",
    });
    try {
      const files = await Promise.all(
        t.pins.map(async (path) => ({
          path,
          content:
            path === active?.path ? active.content : await api.read(path),
        })),
      );
      const out = await api.run({
        id: t.id,
        role: t.role,
        mode,
        prompt,
        files,
        history,
        provider,
        via,
        model: t.model,
        profile: t.profile,
      });
      const message = {
        ...out,
        role: "assistant",
        content: out.reply,
        sid,
        agent: t.role + " / " + (t.model || info.name),
      };
      patch(t.id, (v) => ({ messages: [...v.messages, message] }));
      record({
        id: sid,
        started,
        ended: Date.now(),
        role: t.role,
        mode,
        concepts: out.concepts,
        edits: 0,
        ...(out.score == null ? {} : { score: out.score }),
      });
    } catch (e) {
      patch(t.id, (v) => ({
        messages: [
          ...v.messages,
          { role: "assistant", content: e.message, error: true },
        ],
      }));
    } finally {
      update((o) => ({ ...o, [t.id]: null }));
    }
  }
  if (!t) return null;
  const title = (v) =>
    v.messages[0]?.content.slice(0, 42) || "New " + v.role + " thread";
  return (
    <section className="threads">
      <div className="bar">
        <button
          aria-expanded={projects}
          onClick={() => show(!projects)}
          title="All conversations"
        >
          <MessagesSquare />
          Threads · {items.length} <ChevronDown size={14} />
        </button>
        <div />
        <button title="New thread" onClick={() => create()}>
          <Plus />
        </button>
        <button title="Provider settings" onClick={() => settings()}>
          <SlidersHorizontal />
        </button>
      </div>
      {projects && (
        <div className="threadList">
          {items.map((v) => (
            <div className="row" key={v.id}>
              <button
                onClick={() => {
                  pick(v.id);
                  show(false);
                }}
              >
                {busy[v.id] ? "◉ " : ""}
                {title(v)}
              </button>
              <button
                title="Delete thread"
                disabled={!!busy[v.id]}
                onClick={() => {
                  if (confirm("Delete this conversation?")) {
                    const left = items.filter((x) => x !== v);
                    if (!left.length) left.push(fresh());
                    set(left);
                    pick(left[0].id);
                  }
                }}
              >
                <Trash2 />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="threadStrip" hidden={items.length < 2}>
        {items.map((v) => (
          <button
            key={v.id}
            title={title(v)}
            aria-pressed={v.id === t.id}
            onClick={() => pick(v.id)}
          >
            {busy[v.id] ? "◉ " : ""}
            {v.messages.length
              ? title(v)
              : v.role + " " + (items.length - items.indexOf(v))}
          </button>
        ))}
      </div>
      <div className="talk" ref={scroll}>
        {!t.messages.length && (
          <article className="blank">
            <h2>
              {t.role === "examiner"
                ? "Defend your code"
                : "Ask your " + t.role}
            </h2>
            <p>
              {provider === "local"
                ? "Offline tools use local pattern checks. Connect a provider in settings for AI responses."
                : "Only attached files and conversation history go to " +
                  info.name +
                  (t.profile
                    ? " (" +
                      (config.profileNames?.[t.profile] ||
                        "Account unavailable") +
                      ")"
                    : "") +
                  "."}
            </p>
            {active && !t.pins.includes(active.path) && (
              <button
                title={"Attach " + active.path}
                onClick={() => change({ pins: [...t.pins, active.path] })}
              >
                <FileIcon path={active.path} />
                <span>Attach {active.path.split("/").pop()}</span>
                <Plus />
              </button>
            )}
            <button
              onClick={() =>
                send(
                  t.role === "examiner"
                    ? "Start my project viva."
                    : "Review the attached code for edge cases.",
                )
              }
            >
              {t.role === "examiner" ? "Begin viva" : "Check edge cases"}{" "}
              <ArrowUp />
            </button>
            <button onClick={() => create("examiner")}>
              New project viva <Plus />
            </button>
          </article>
        )}
        {t.messages.map((m, i) => (
          <article key={i} className={m.role + (m.error ? " error" : "")}>
            <b>{m.role === "user" ? "You" : m.agent || "Studio"}</b>
            <div className="copy">
              <Answer content={m.content} />
            </div>
            {m.score != null && <strong>Viva · {m.score}/100</strong>}
            {m.edits?.map((edit, j) => (
              <button
                key={j}
                className="outline"
                disabled={!!edit.decision}
                onClick={() =>
                  review({ ...edit, thread: t.id, sid: m.sid, index: j })
                }
              >
                {edit.decision ? <Check /> : <GitCompare />}
                {edit.decision || "Review"} {edit.path}
              </button>
            ))}
            {m.commands?.map((cmd) => (
              <button
                key={cmd}
                className="outline"
                onClick={() => command(cmd)}
              >
                <Terminal />
                {cmd}
              </button>
            ))}
          </article>
        ))}
        {busy[t.id] && <p role="status">{busy[t.id]}…</p>}
      </div>
      <div className="composer">
        <div className="pins">
          {t.pins.map((p) => (
            <button
              key={p}
              title={p}
              onClick={() => change({ pins: t.pins.filter((x) => x !== p) })}
            >
              <FileIcon path={p} />
              {p.split("/").pop()} <X />
            </button>
          ))}
        </div>
        <textarea
          aria-label="Message agent"
          value={t.input}
          disabled={!!busy[t.id]}
          onChange={(e) => change({ input: e.target.value })}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              send();
            }
          }}
          placeholder={"Ask " + t.role + "…"}
        />
        <div className="controls">
          <button
            title="Attach active file"
            disabled={!active}
            onClick={() =>
              change({ pins: [...new Set([...t.pins, active.path])] })
            }
          >
            <Paperclip />
          </button>
          <select
            aria-label="Agent role"
            disabled={!!busy[t.id]}
            value={t.role}
            onChange={(e) => change({ role: e.target.value })}
          >
            {roles.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
          <span className="sendHint">Enter to send</span>
          {busy[t.id] ? (
            <button
              className="stopAgent"
              title="Stop agent"
              onClick={() => api.cancel(t.id)}
            >
              <Square />
            </button>
          ) : (
            <button
              className="primary"
              title="Send"
              disabled={!t.input.trim()}
              onClick={() => send()}
            >
              <ArrowUp />
            </button>
          )}
        </div>
        <ModelButton
          value={{ provider, via, model: t.model, profile: t.profile }}
          config={config}
          settings={settings}
          disabled={!!busy[t.id]}
          choose={(choice) => change({ ...choice, consent: null })}
        />
      </div>
    </section>
  );
}
