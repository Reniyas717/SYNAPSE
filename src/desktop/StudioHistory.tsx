"use client";

import { useEffect, useRef, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { cloud } from "../cloud";
import {
  modes,
  mergeMetrics,
  parseMetrics,
  serialize,
  type Metric,
} from "./metrics";
import s from "./history.module.css";

export default function StudioHistory({ student }: { student: string }) {
  const storage = "synapse:studio:imports:" + student;
  const file = useRef<HTMLInputElement>(null);
  const [local, setLocal] = useState<Metric[]>([]);
  const [remote, setRemote] = useState<Metric[]>([]);
  const [status, notify] = useState("");
  const [refresh, load] = useState(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storage);
      setLocal(saved ? parseMetrics(saved) : []);
    } catch {
      notify("Could not load this browser’s saved imports.");
    }
  }, [storage]);

  useEffect(() => {
    if (!cloud || student === "demo") return;
    let active = true;
    notify("Checking your desktop history…");
    void cloud
      .from("studio_metrics")
      .select("id,day,mode,seconds,edits,topics,score")
      .eq("student", student)
      .order("day", { ascending: false })
      .order("id")
      .limit(1000)
      .then(({ data, error }) => {
        if (!active) return;
        if (error)
          notify(
            "Could not refresh desktop history. Check your connection and database setup.",
          );
        else {
          setRemote(data as Metric[]);
          notify("");
        }
      });
    return () => {
      active = false;
    };
  }, [refresh, student]);

  async function read(f: File) {
    try {
      if (f.size > 512000) throw Error();
      const rows = parseMetrics(await f.text());
      const next = mergeMetrics(rows, local);
      localStorage.setItem(storage, serialize(next));
      setLocal(next);
      notify(
        "Imported " +
          rows.length +
          " sessions into this browser. Repeated entries count once.",
      );
    } catch {
      notify(
        "Import failed. Choose a Synapse desktop summary under 500 KB and allow local storage.",
      );
    }
  }
  const all = mergeMetrics(remote, local);
  return (
    <section className={s.history}>
      <div className={s.heading}>
        <h2>Desktop activity</h2>
        <input
          ref={file}
          type="file"
          hidden
          accept=".json,application/json"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void read(f);
          }}
        />
        <button onClick={() => file.current?.click()}>
          <Download />
          Import summary
        </button>
        {student !== "demo" && (
          <button onClick={() => load((n) => n + 1)}>
            <RefreshCw />
            Refresh
          </button>
        )}
        {!!local.length && (
          <button
            onClick={() => {
              localStorage.removeItem(storage);
              setLocal([]);
              notify("Local imports cleared.");
            }}
          >
            Clear imports
          </button>
        )}
      </div>
      <p>
        {student === "demo"
          ? "Open Study in the desktop IDE and export a summary."
          : "Use Sync now in desktop Study to share activity with this account."}{" "}
        Imported files stay in this browser.
      </p>
      <div role="status">{status}</div>
      {all.length > 0 && (
        <>
          <h3>
            Across {all.length} desktop{" "}
            {all.length === 1 ? "session" : "sessions"}
          </h3>
          <div className={s.scroll}>
            <table>
              <thead>
                <tr>
                  <th>Mode</th>
                  <th>Sessions</th>
                  <th>Elapsed</th>
                  <th>Edits</th>
                  <th>Mean score</th>
                </tr>
              </thead>
              <tbody>
                {modes.map((mode) => {
                  const rows = all.filter((x) => x.mode === mode);
                  const scores = rows.flatMap((r) =>
                    r.score === null ? [] : [r.score],
                  );
                  const time = rows.reduce((sum, r) => sum + r.seconds, 0);
                  return (
                    <tr key={mode}>
                      <th scope="row">{mode}</th>
                      <td>{rows.length}</td>
                      <td>
                        {Math.floor(time / 60)}m {time % 60}s
                      </td>
                      <td>{rows.reduce((sum, r) => sum + r.edits, 0)}</td>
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
          </div>
          <p>
            Latest session on {all[0].day} UTC. Scores exclude ungraded
            sessions. Showing up to 1,000 sessions.
          </p>
        </>
      )}
    </section>
  );
}
