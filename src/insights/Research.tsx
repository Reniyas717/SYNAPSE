import { useState } from "react";
import { Download, Printer } from "lucide-react";
import { dayLabel, elapsed } from "./calendar";
import { download } from "./export";
import { compare, metrics, modeKeys, modes, percent } from "./metrics";
import type { Session } from "./types";
import s from "./insights.module.css";

export default function Research({
  sessions,
  demo,
}: {
  sessions: Session[];
  demo: boolean;
}) {
  const [choice, setChoice] = useState("");
  const titles = new Map(sessions.map((x) => [x.challengeId, x.title]));
  const subset = sessions.filter((x) => !choice || x.challengeId === choice);
  const { gap } = compare(subset);
  return (
    <>
      <div className={s.row}>
        <h1>Study report</h1>
        <div className={s.actions}>
          <button
            disabled={!subset.length}
            onClick={() => download(subset, demo)}
          >
            <Download size={15} /> CSV
          </button>
          <button onClick={() => window.print()}>
            <Printer size={15} /> Print / PDF
          </button>
        </div>
      </div>
      <div className={s.row}>
        <p>
          {demo ? "SYNAPSE demo data" : "SYNAPSE personal practice"} ·{" "}
          {dayLabel(Date.now())} · {titles.get(choice) ?? "All challenges"}
        </p>
        <select
          aria-label="Filter report by challenge"
          value={choice}
          onChange={(e) => setChoice(e.target.value)}
        >
          <option value="">All challenges</option>
          {Array.from(titles, ([id, title]) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </select>
      </div>
      <section>
        <h2>How does assistance affect your results?</h2>
        <div className={s.scroll}>
          <table>
            <thead>
              <tr>
                <th>Mode</th>
                <th>Runs</th>
                <th>Pass rate</th>
                <th>Avg. time</th>
                <th>Avg. hints</th>
                <th>Avg. viva</th>
                <th>Vivas</th>
              </tr>
            </thead>
            <tbody>
              {modeKeys.map((key) => {
                const m = metrics(subset.filter((x) => x.mode === key));
                return (
                  <tr key={key}>
                    <th>{modes[key]}</th>
                    <td>{m.count}</td>
                    <td>
                      <div className={s.bar}>
                        <i style={{ width: percent(m.rate ?? 0) }} />
                      </div>
                      {percent(m.rate)}
                    </td>
                    <td>{m.time === null ? "—" : elapsed(m.time)}</td>
                    <td>{m.hints?.toFixed(1) ?? "—"}</td>
                    <td>{percent(m.viva)}</td>
                    <td>{m.vivas}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p>
          {gap === null
            ? "Try independent mode and an AI mode on the same challenge to see the gap."
            : gap === 0
              ? "Pass rates match within one percentage point."
              : "With AI available, your pass rate was " +
                Math.abs(gap) +
                " percentage point" +
                (Math.abs(gap) === 1 ? "" : "s") +
                (gap > 0 ? " higher." : " lower.")}
        </p>
      </section>
      <section>
        <h2>Reading the results</h2>
        <p>
          Independent runs disable AI. Adaptive runs offer guided help.
          Unrestricted runs allow full responses. The gap pools both AI modes,
          even when you requested no hints.
        </p>
        <p>
          Each saved run counts once. Viva averages include scored answers only.
          A dash indicates missing observations. Repeated practice, challenge
          difficulty and self-selection can change the results. These
          comparisons cannot establish causation or measure dependency by
          themselves.
        </p>
        <h2>Challenge breakdown</h2>
        <div className={s.scroll}>
          <table>
            <thead>
              <tr>
                <th>Challenge</th>
                {modeKeys.map((key) => (
                  <th key={key}>{modes[key]} passes</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from(titles, ([id, title]) =>
                choice && choice !== id ? null : (
                  <tr key={id}>
                    <th>{title}</th>
                    {modeKeys.map((key) => {
                      const m = metrics(
                        subset.filter(
                          (x) => x.mode === key && x.challengeId === id,
                        ),
                      );
                      return (
                        <td key={key}>
                          {m.count ? m.passed + " / " + m.count : "—"}
                        </td>
                      );
                    })}
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
        {!subset.length && (
          <p>Complete a challenge to add your first observation.</p>
        )}
      </section>
    </>
  );
}
