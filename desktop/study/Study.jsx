import React, { useState } from "react";
import { Download } from "lucide-react";
import { serialize, summaries, modes } from "../../src/desktop/metrics";
import Account from "./Account";
import Recall from "./Recall";
import "./study.css";

export default function Study({ sessions = [], onGhost }) {
  const [notice, notify] = useState("");
  const metrics = [...sessions]
    .sort((a, b) => b.ended - a.ended)
    .slice(0, 1000);
  function save() {
    try {
      const data = serialize(summaries(metrics));
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob([data], { type: "application/json" }),
      );
      link.download =
        "synapse-summary-" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      notify("Open Progress on the web and choose Import summary.");
    } catch {
      notify(
        "One of the sessions is incomplete. Finish your session and retry.",
      );
    }
  }
  return (
    <div className="studioStudy">
      <section>
        <div className="studyRow">
          <h3>
            Activity{" "}
            <span>
              {metrics.length} {metrics.length === 1 ? "session" : "sessions"}
            </span>
          </h3>
          <button onClick={save} disabled={!metrics.length}>
            <Download size={15} />
            Export summary
          </button>
        </div>
        <p>
          Exports and sync include a random session ID, UTC date, mode,
          duration, edit count, topic count and score. Your code, chats and
          topic names stay out of both.
        </p>
        <div role="status">{notice}</div>
        {metrics.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Mode</th>
                <th>Sessions</th>
                <th>Edits</th>
                <th>Mean score</th>
              </tr>
            </thead>
            <tbody>
              {modes.map((mode) => {
                const rows = metrics.filter((s) => s.mode === mode);
                const scores = rows.flatMap((r) =>
                  r.score == null ? [] : [r.score],
                );
                return (
                  <tr key={mode}>
                    <th scope="row">{mode}</th>
                    <td>{rows.length}</td>
                    <td>{rows.reduce((n, r) => n + r.edits, 0)}</td>
                    <td>
                      {scores.length
                        ? Math.round(
                            scores.reduce((a, b) => a + b, 0) / scores.length,
                          ) + "%"
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
      <Recall sessions={sessions} onGhost={onGhost} />
      <Account sessions={metrics} />
    </div>
  );
}
