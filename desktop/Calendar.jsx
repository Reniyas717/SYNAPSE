import { useEffect, useMemo, useState } from "react";
import { Maximize2, GitCommitHorizontal } from "lucide-react";
import { calendar, intensity } from "./calendar.cjs";
import "./calendar.css";

const month = new Intl.DateTimeFormat("en", { month: "short" });
const label = new Intl.DateTimeFormat("en", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const commits = (n) => n.toLocaleString() + " commit" + (n === 1 ? "" : "s");
const describe = (d) => label.format(d.date) + " · " + commits(d.count);

export default function Calendar({ full = false, expand, openCommit }) {
  const [counts, set] = useState();
  useEffect(() => {
    let active = true;
    window.studio
      .git("activity")
      .then((v) => {
        if (active) set(v);
      })
      .catch(() => {
        if (active) set(null);
      });
    return () => {
      active = false;
    };
  }, []);
  if (!counts)
    return (
      <p>
        {counts === null
          ? "Activity unavailable. Refresh Git to try again."
          : "Loading activity..."}
      </p>
    );
  return <Grid {...{ counts, full, expand, openCommit }} />;
}
function Grid({ counts, full, expand, openCommit }) {
  const days = useMemo(() => calendar(counts, full), [counts, full]);
  const total = days.reduce((n, d) => n + d.count, 0);
  const active = days.filter((d) => d.count);
  const peak = Math.max(...days.map((d) => d.count));
  const [hover, point] = useState(null);
  const [selected, choose] = useState(active.at(-1) || days.at(-1));
  const [cursor, move] = useState(days.indexOf(selected));
  const cols = days.at(-1).col;
  const months = days.filter(
    (d) => d.date.getDate() === 1 && d.col <= cols - 2,
  );
  if (!months.length || months[0].col >= 4) months.unshift(days[0]);
  function keydown(e) {
    const jump = {
      ArrowLeft: -7,
      ArrowRight: 7,
      ArrowUp: -1,
      ArrowDown: 1,
      Home: -cursor,
      End: days.length - 1 - cursor,
    };
    if (!Object.hasOwn(jump, e.key)) return;
    e.preventDefault();
    const index = Math.min(days.length - 1, Math.max(0, cursor + jump[e.key]));
    e.currentTarget.querySelectorAll("button")[index].focus();
  }
  return (
    <section
      className={"activityGrid" + (full ? " year" : "")}
      aria-label="Repository commits"
    >
      <div className="activityTitle">
        <strong>{commits(total)}</strong>
        {full ? (
          <span>in the last 365 days</span>
        ) : (
          <button
            onClick={expand}
            title="View last 365 days"
            aria-label="View last 365 days"
          >
            <Maximize2 />
          </button>
        )}
      </div>
      <div className="activityScope">
        {full
          ? "All authors across local and remote-tracking branches. Dates use local commit time."
          : "13 weeks · All branches"}
      </div>
      <div className="activityScroll">
        <div className="activityPlot" style={{ "--weeks": cols }}>
          <div className="activityMonths">
            {months.map((d) => (
              <span key={d.key} style={{ gridColumn: d.col + " / span 3" }}>
                {month.format(d.date)}
              </span>
            ))}
          </div>
          <div className="activityLabels">
            {["Mon", "Wed", "Fri"].map((name, i) => (
              <span style={{ gridRow: i * 2 + 2 }} key={name}>
                {name}
              </span>
            ))}
          </div>
          <div
            className="activityDays"
            onKeyDown={keydown}
            onMouseLeave={() => point(null)}
          >
            {days.map((d, i) => (
              <button
                key={d.key}
                title={describe(d)}
                aria-label={describe(d)}
                style={{ gridRow: d.row, gridColumn: d.col }}
                data-level={intensity(d.count, peak)}
                aria-pressed={d === selected}
                tabIndex={i === cursor ? 0 : -1}
                onFocus={() => {
                  move(i);
                  point(d);
                }}
                onBlur={() => point(null)}
                onMouseEnter={() => point(d)}
                onClick={() => choose(d)}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="activityKey">
        {full && hover && <span className="hoverDate">{describe(hover)}</span>}
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((i) => (
          <i key={i} data-level={i} />
        ))}
        <span>More</span>
      </div>
      <div className="activityDetail" aria-live="polite">
        {describe(full ? selected : hover || selected)}
      </div>
      {full && (
        <DayLog key={selected.key} day={selected} openCommit={openCommit} />
      )}
    </section>
  );
}
function DayLog({ day, openCommit }) {
  const [rows, set] = useState();
  useEffect(() => {
    if (!day.count) return;
    let active = true;
    window.studio
      .git("day", day.key)
      .then((log) => {
        if (active) set(log.trim().split("\n").filter(Boolean));
      })
      .catch(() => {
        if (active) set(null);
      });
    return () => {
      active = false;
    };
  }, [day]);
  if (!day.count) return <p>No commits on this date.</p>;
  if (!rows)
    return (
      <p>{rows === null ? "Could not load commits." : "Loading commits..."}</p>
    );
  return (
    <div className="dayLog">
      {day.count > rows.length && (
        <p>
          Showing the latest {rows.length} of {day.count} commits.
        </p>
      )}
      {rows.map((row) => {
        const hash = row.split(" ")[0];
        return (
          <button key={hash} onClick={() => openCommit(hash)}>
            <GitCommitHorizontal />
            <code>{hash}</code>
            <span>{row.slice(hash.length + 1)}</span>
          </button>
        );
      })}
    </div>
  );
}
