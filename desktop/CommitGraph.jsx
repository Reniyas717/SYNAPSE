import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  GitBranch,
  GitMerge,
  Cloud,
  Tag,
  Maximize2,
  Search,
  X,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  FileDiff,
} from "lucide-react";
import { DialogLayer, ExpandButton } from "./Layout";
import { layout } from "./lanes.cjs";
import "./graph.css";

const api = window.studio;
const short = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});
const color = (i) => "var(--rail" + i + ")";
const title = (c) =>
  [
    c.subject,
    c.author + "  /  " + new Date(c.time).toLocaleString(),
    c.hash.slice(0, 10),
    c.refs.map((r) => r.name).join(", "),
  ]
    .filter(Boolean)
    .join("\n");
function Rails({ row, full }) {
  const h = full ? 58 : 45;
  const mid = h / 2;
  const x = (i) => 9 + i * 13;
  const width = x(row.width - 1) + 10;
  // Keep the same horizontal scale on both sides of a row boundary.
  return (
    <svg
      className="railSvg"
      style={{ width }}
      width={width}
      height={h}
      aria-hidden="true"
    >
      {row.edges.map((edge, i) => {
        const start = x(edge.from),
          end = x(edge.to);
        const y = edge.bottom ? mid : 0;
        return (
          <path
            key={i}
            stroke={color(edge.color)}
            strokeWidth="1.8"
            fill="none"
            d={
              edge.top
                ? "M" + start + " 0 V" + mid
                : "M" +
                  start +
                  " " +
                  y +
                  " V" +
                  mid +
                  " C" +
                  start +
                  " " +
                  (h - 7) +
                  " " +
                  end +
                  " " +
                  (h - 17) +
                  " " +
                  end +
                  " " +
                  h
            }
          />
        );
      })}
      <circle
        cx={x(row.at)}
        cy={mid}
        r={row.head ? 6 : 4.2}
        stroke={color(row.color)}
        strokeWidth="2"
        fill={
          row.parents.length > 1 || row.head ? "var(--panel)" : color(row.color)
        }
      />
      {row.head && (
        <circle cx={x(row.at)} cy={mid} r="3" fill={color(row.color)} />
      )}
    </svg>
  );
}
function Refs({ row, compact = false }) {
  const refs = compact
    ? [row.refs.find((r) => r.kind === "branch") || row.refs[0]]
    : row.refs;
  return (
    <>
      {refs.map(({ kind, name }) => {
        const Icon =
          kind === "tag" ? Tag : kind === "remote" ? Cloud : GitBranch;
        return (
          <span key={kind + name} className={"gitRef " + kind} title={name}>
            <Icon />
            <span>{name}</span>
          </span>
        );
      })}
      {compact && row.refs.length > 1 && <small>+{row.refs.length - 1}</small>}
    </>
  );
}
function Row({ row, full, selected, choose, muted }) {
  return (
    <button
      className={"commitRow" + (muted ? " faded" : "")}
      title={title(row)}
      onClick={() => choose(row)}
      aria-pressed={selected}
      data-hash={row.hash}
    >
      <Rails row={row} full={full} />
      <span className="commitText">
        <span className="commitSubject">
          {row.parents.length > 1 && <GitMerge />}
          <span>{row.subject || "Untitled commit"}</span>
        </span>
        <span className="commitMeta">
          {row.refs.length > 0 && <Refs row={row} compact />}
          {(full || !row.refs.length) && (
            <span className="commitAuthor">{row.author}</span>
          )}
          {full && <code>{row.hash.slice(0, 7)}</code>}
          <time>{short.format(row.time)}</time>
        </span>
      </span>
    </button>
  );
}
function Inspect({ row, diff }) {
  const [text, set] = useState(null);
  const [copied, mark] = useState(false);
  useEffect(() => {
    let active = true;
    api
      .git("patch", row.hash)
      .then((t) => {
        if (active) set(t.replace(/^\r?\n+/, ""));
      })
      .catch(() => {
        if (active) set(false);
      });
    return () => {
      active = false;
    };
  }, [row.hash]);
  return (
    <section className="commitInspect">
      <div className="commitInfo">
        <div className="commitTools">
          <button
            title="Copy commit hash"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(row.hash);
                mark(true);
              } catch {
                mark(false);
              }
            }}
          >
            {copied ? <Check /> : <Copy />}
            <code>{row.hash.slice(0, 10)}</code>
          </button>
          <button
            title="Open Git changes"
            onClick={() => diff("show", row.hash)}
          >
            <FileDiff />
            Open diff
          </button>
        </div>
        <h3>{row.subject || "Untitled commit"}</h3>
        <p>
          {row.author} &middot; {new Date(row.time).toLocaleString()}
        </p>
        <div className="commitRefs">
          {row.head && <strong>HEAD</strong>}
          <Refs row={row} />
        </div>
      </div>
      {text === null ? (
        <p>Loading changes...</p>
      ) : text === false ? (
        <p>Could not load this commit.</p>
      ) : !text.trim() ? (
        <p>No file changes in this commit.</p>
      ) : (
        <pre className="patchPreview">
          {text.split("\n").map((line, i) => (
            <span
              key={i}
              className={
                line.startsWith("+++ ") || line.startsWith("--- ")
                  ? "fileHeader"
                  : line.startsWith("+")
                    ? "added"
                    : line.startsWith("-")
                      ? "removed"
                      : line.startsWith("@@") || line.startsWith("diff --git")
                        ? "hunk"
                        : ""
              }
            >
              {line + "\n"}
            </span>
          ))}
          {text.length === 80000 && "Preview truncated"}
        </pre>
      )}
    </section>
  );
}
function Browser({ rows, initial, close, diff, more, load, loading, error }) {
  const [hash, pick] = useState(initial.hash);
  const [query, filter] = useState("");
  const list = useRef(null);
  const matches = useMemo(
    () =>
      rows.filter((c) =>
        [c.hash, c.author, c.subject, ...c.refs.map((r) => r.name)]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      ),
    [rows, query],
  );
  const row = rows.find((r) => r.hash === hash) || rows[0];
  const index = matches.indexOf(row);
  function step(n) {
    if (matches.length)
      pick(
        matches[(Math.max(index, 0) + n + matches.length) % matches.length]
          .hash,
      );
  }
  useEffect(() => {
    if (query && index < 0 && matches.length) pick(matches[0].hash);
  }, [matches, index, query]);
  useEffect(() => {
    list.current
      ?.querySelector('[aria-pressed="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [hash]);
  return createPortal(
    <DialogLayer className="overlay" label="Commit history" close={close}>
      <section className="sheet historyGraph">
        <div className="sheetTools">
          <h2>Commit history</h2>
          <ExpandButton />
          <button className="close" aria-label="Close history" onClick={close}>
            <X />
          </button>
        </div>
        <div className="historyBody">
          <div className="historyLeft">
            <div className="graphSearch">
              <Search />
              <input
                aria-label="Search loaded commits"
                placeholder="Search message, author, ref or hash"
                value={query}
                onChange={(e) => filter(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") step(e.shiftKey ? -1 : 1);
                }}
              />
              {query && (
                <button title="Clear search" onClick={() => filter("")}>
                  <X />
                </button>
              )}
            </div>
            <div className="historyCount">
              <span aria-live="polite">
                {query
                  ? matches.length
                    ? index + 1 + " of " + matches.length + " matches"
                    : "No matches in loaded commits"
                  : rows.length + " commits loaded"}
              </span>
              <button
                title="Previous commit"
                disabled={!matches.length}
                onClick={() => step(-1)}
              >
                <ChevronUp />
              </button>
              <button
                title="Next commit"
                disabled={!matches.length}
                onClick={() => step(1)}
              >
                <ChevronDown />
              </button>
            </div>
            <div className="historyRows" ref={list}>
              {rows.map((r) => (
                <Row
                  key={r.hash}
                  row={r}
                  full
                  muted={query && !matches.includes(r)}
                  selected={r === row}
                  choose={(r) => {
                    if (!matches.includes(r)) filter("");
                    pick(r.hash);
                  }}
                />
              ))}
              {error && <p>{error}</p>}
              {more && (
                <button
                  className="moreHistory"
                  disabled={loading}
                  onClick={load}
                >
                  {loading ? "Loading..." : "Load older commits"}
                </button>
              )}
            </div>
          </div>
          <Inspect
            key={row.hash}
            row={row}
            diff={(op, value) => {
              close();
              diff(op, value);
            }}
          />
        </div>
      </section>
    </DialogLayer>,
    document.body,
  );
}
export default function CommitGraph({ diff }) {
  const [current, scope] = useState(false);
  const [data, set] = useState([]);
  const [more, hasMore] = useState(false);
  const [loading, busy] = useState(true);
  const [error, report] = useState("");
  const [initial, open] = useState(null);
  const serial = useRef(0);
  const rows = useMemo(() => layout(data), [data]);
  async function load(offset) {
    const request = ++serial.current;
    busy(true);
    report("");
    try {
      const page = await api.git("graph", { offset, current });
      if (serial.current !== request) return;
      set((old) =>
        offset
          ? [
              ...old,
              ...page.rows.filter((r) => !old.some((c) => c.hash === r.hash)),
            ]
          : page.rows,
      );
      hasMore(page.more);
    } catch {
      if (serial.current === request)
        report("History unavailable. Refresh Git to retry.");
    } finally {
      if (serial.current === request) busy(false);
    }
  }
  useEffect(() => {
    set([]);
    hasMore(false);
    load(0);
    return () => {
      serial.current++;
    };
  }, [current]);
  return (
    <section className="graphPanel">
      <div className="graphHead">
        <strong>History</strong>
        <select
          aria-label="History scope"
          value={current ? "current" : "all"}
          onChange={(e) => scope(e.target.value === "current")}
        >
          <option value="all">All refs</option>
          <option value="current">HEAD</option>
        </select>
        <button
          disabled={!rows.length}
          title="Expand commit history"
          onClick={() => open(rows[0])}
        >
          <Maximize2 />
        </button>
      </div>
      {error && <p>{error}</p>}
      {!rows.length && !error && (
        <p>{loading ? "Loading history..." : "No commits yet."}</p>
      )}
      {rows.slice(0, 20).map((row) => (
        <Row key={row.hash} row={row} choose={open} />
      ))}
      {rows.length > 20 && (
        <button className="moreHistory" onClick={() => open(rows[20])}>
          Browse older commits
        </button>
      )}
      {initial && (
        <Browser
          {...{ initial, rows, more, loading, error, diff }}
          close={() => open(null)}
          load={() => load(data.length)}
        />
      )}
    </section>
  );
}
