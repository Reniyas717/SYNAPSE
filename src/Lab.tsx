import { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import type { Session } from "./insights/types";
import type { Source } from "./Import";
import { cloud } from "./cloud";
import Panel from "./mentor/Panel";
import { challenges } from "./ide/challenges";
const Workspace = dynamic(() => import("./ide/Workspace"), {
  ssr: false,
  loading: () => <p>Opening editor…</p>,
});
export type Attempt = {
  id: string;
  mode: Session["mode"];
  room?: string;
  file?: Source;
};
export function Lab({
  attempt,
  student,
  token,
  save,
  exit,
}: {
  attempt: Attempt;
  student: string;
  token?: string;
  save: (s: Session) => void;
  exit: () => void;
}) {
  const c = challenges.find((x) => x.id === attempt.id)!;
  const [code, edit] = useState(""),
    [winner, set] = useState("");
  const record = useRef<Session>({
    id: crypto.randomUUID(),
    challengeId: c.id,
    title: c.title,
    concept: c.topic,
    started: Date.now(),
    ended: 0,
    frames: [],
    hints: 0,
    mode: attempt.mode,
    passed: false,
  });
  const s = record.current;
  useEffect(() => {
    if (!attempt.room) return;
    const t = setInterval(async () => {
      const { data } = await cloud!
        .from("duels")
        .select("winner")
        .eq("id", attempt.room)
        .single();
      if (data?.winner) {
        set(data.winner === student ? "You won" : "Opponent won");
        clearInterval(t);
      }
    }, 2200);
    return () => clearInterval(t);
  }, [attempt.room, student]);
  function capture(value: string) {
    s.passed = false;
    edit(value);
    const time = Date.now(),
      last = s.frames.at(-1);
    if (last && time - last.time < 1500) s.frames.pop();
    s.frames.push({ time, code: value.slice(0, 8000) });
    if (s.frames.length > 45) s.frames.shift();
  }
  return (
    <>
      <div className="toolbar">
        <b>{c.title}</b>
        <small>
          {attempt.room ? winner || "RACING" : attempt.mode.toUpperCase()}
        </small>
        <button
          className="primary"
          onClick={() => {
            if (c.id !== "project") save({ ...s, ended: Date.now() });
            exit();
          }}
        >
          {c.id === "project" ? "Close project" : "Finish session"}
        </button>
      </div>
      <div className="lab">
        <div>
          <Workspace
            key={c.id}
            challengeId={c.id}
            studentId={
              student +
              (attempt.room ||
                (attempt.mode === "control" ? ":solo:" + s.id : ""))
            }
            initialFile={attempt.file}
            onEdit={capture}
            onResult={(passed) => {
              s.passed = passed;
              if (passed && attempt.room)
                void cloud!
                  .rpc("race", { room: attempt.room, finish: true })
                  .then(({ error }) => {
                    if (error) set("Check result");
                  });
            }}
          />
        </div>
        <div>
          <Panel
            code={code}
            task={c.title + " — " + c.description}
            token={token}
            mode={attempt.mode}
            onHint={() => s.hints++}
            onScore={(n) => (s.score = n)}
          />
        </div>
      </div>
    </>
  );
}
