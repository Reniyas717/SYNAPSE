import { useState } from "react";
import type { Session } from "./insights/types";
export function Coach({
  token,
  sessions,
}: {
  token?: string;
  sessions: Session[];
}) {
  const [reply, set] = useState(""),
    [busy, wait] = useState(false);
  const solo = sessions.filter((x) => x.mode === "control").slice(0, 5);
  async function request(twin: boolean) {
    if (!token || busy) return;
    const sample = twin ? solo : sessions.slice(0, 12);
    const data = sample.map(
      ({ title, mode, hints, score, passed, started, ended, frames }) => ({
        title,
        mode,
        hints,
        score,
        passed,
        seconds: Math.round((ended - started) / 1000),
        excerpt: twin ? frames.at(-1)?.code.slice(0, 700) : undefined,
      }),
    );
    wait(true);
    try {
      const response = await fetch("/api/mentor", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({
          kind: "hint",
          mode: "unrestricted",
          task: twin
            ? "Model an illustrative coding peer from these independent attempts."
            : "Design a personal study roadmap.",
          code: JSON.stringify(data),
          history: [],
          input: twin
            ? "Simulate how a peer with similar solution habits might approach finding the last occurrence of a value. Give short pseudocode, identify a possible mistake, and contrast with an expert approach. Label guesses as hypothetical. Do not infer personal traits."
            : "Give three specific practice steps for the coming week based on these results. For each include an exercise, an independent check and a mastery criterion. Use plain text.",
        }),
      });
      if (!response.ok) throw Error();
      set((await response.json()).reply);
    } catch {
      set("Coach unavailable. Your scheduled practice is still available.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="coach">
      <h2>Personal coaching</h2>
      <p>
        {!token
          ? "Sign in to generate a plan or simulate a coding peer. The demo uses your recorded practice schedule."
          : "Plans use your last 12 results. ShadowCoder sends excerpts from up to five independent attempts to Groq to simulate a peer. Its predictions are hypothetical."}
      </p>
      {token && (
        <div className="actions">
          <button
            disabled={busy || !sessions.length}
            onClick={() => request(false)}
          >
            Plan my week
          </button>
          <button disabled={busy || !solo.length} onClick={() => request(true)}>
            Simulate ShadowCoder
          </button>
        </div>
      )}
      <p role="status" style={{ whiteSpace: "pre-wrap" }}>
        {busy ? "Reviewing attempts…" : reply}
      </p>
    </section>
  );
}
