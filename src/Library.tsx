import { useCallback, useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { challenges } from "./ide/challenges";
import type { Session } from "./insights/types";
import type { Attempt } from "./Lab";
import { Duel } from "./Duel";
import { Import } from "./Import";
export function Library({
  student,
  sessions,
  start,
}: {
  student: string;
  sessions: Session[];
  start: (a: Attempt) => void;
}) {
  const [mode, set] = useState<Session["mode"]>("adaptive");
  const race = useCallback(
    (id: string, room: string) => start({ id, room, mode: "control" }),
    [start],
  );
  return (
    <>
      <div className="heading">
        <div>
          <small>WORKSPACE / PRACTICE</small>
          <h1>Choose a challenge</h1>
        </div>
        <label>
          Assistance{" "}
          <select
            value={mode}
            onChange={(e) => set(e.target.value as typeof mode)}
          >
            <option value="adaptive">Adaptive hints</option>
            <option value="control">No AI</option>
            <option value="unrestricted">Unrestricted AI</option>
          </select>
        </label>
      </div>
      <p>
        Start with your own approach. Run tests, then explain your reasoning.
        Finish to record your attempt and a replay of your code.
      </p>
      <div className="list">
        {challenges.map((c, i) => (
          <button key={c.id} onClick={() => start({ id: c.id, mode })}>
            <small>0{i + 1}</small>
            <strong>{c.title}</strong>
            <span>{c.topic}</span>
            {sessions.some((s) => s.challengeId === c.id && s.passed) ? (
              <Check aria-label="Passed" />
            ) : (
              <ArrowUpRight />
            )}
          </button>
        ))}
      </div>
      <div className="extras">
        <section>
          <h2>Pair sum duel</h2>
          <p>First to pass the tests wins. No hints during a race.</p>
          <Duel student={student} start={race} />
        </section>
        <section>
          <h2>Open from GitHub</h2>
          <p>Import one public source file. Review it before running.</p>
          <Import open={(file) => start({ id: "project", mode, file })} />
        </section>
      </div>
    </>
  );
}
