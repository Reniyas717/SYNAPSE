import { useEffect, useState } from "react";
import { Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { dayLabel, elapsed } from "./calendar";
import { modes, seconds } from "./metrics";
import type { Session } from "./types";
import s from "./insights.module.css";

function Player({ session }: { session: Session }) {
  const [at, seek] = useState(0);
  const [playing, setPlaying] = useState(false);
  const frames = session.frames;
  const last = frames.length - 1;
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (at + 1 >= last) setPlaying(false);
      seek(Math.min(at + 1, last));
    }, 950);
    return () => clearTimeout(timer);
  }, [playing, at, last]);

  function scrub(index: number) {
    setPlaying(false);
    seek(index);
  }
  const frame = frames[at];
  return (
    <section>
      <div className={s.row}>
        <h2>{session.title}</h2>
        <b>{session.passed ? "Passed" : "Needs work"}</b>
      </div>
      <p>
        {modes[session.mode]} · {elapsed(seconds(session))} · {session.hints}{" "}
        hints · {new Date(session.started).toLocaleString()}
      </p>
      {!frame ? (
        <p>This session has no saved code snapshots.</p>
      ) : (
        <>
          <div className={s.player}>
            <button
              disabled={!at}
              onClick={() => scrub(at - 1)}
              aria-label="Previous snapshot"
            >
              <SkipBack size={15} />
            </button>
            <button
              disabled={!last}
              onClick={() => {
                if (at === last) seek(0);
                setPlaying(!playing);
              }}
              aria-label={playing ? "Pause" : "Play snapshots"}
            >
              {playing ? <Pause size={16} /> : <Play size={16} />}
            </button>
            <button
              disabled={at === last}
              onClick={() => scrub(at + 1)}
              aria-label="Next snapshot"
            >
              <SkipForward size={15} />
            </button>
            <input
              type="range"
              min={0}
              max={last}
              value={at}
              disabled={!last}
              aria-label="Code snapshot"
              onChange={(e) => scrub(+e.target.value)}
            />
            <span>
              {at + 1} / {frames.length}
            </span>
          </div>
          <pre tabIndex={0} aria-label="Saved code">
            <code>{frame.code || "// Empty editor"}</code>
          </pre>
          <p>
            Captured at {elapsed((frame.time - session.started) / 1000)} ·
            Playback advances one snapshot per second.
          </p>
        </>
      )}
    </section>
  );
}

export default function Replay({ sessions }: { sessions: Session[] }) {
  const [id, setId] = useState("");
  const chosen = sessions.find((x) => x.id === id) ?? sessions[0];
  return (
    <>
      <h1>CodeRewind</h1>
      {chosen ? (
        <div className={s.split}>
          <div className={s.list}>
            {sessions.map((x) => (
              <button
                key={x.id}
                aria-pressed={chosen.id === x.id}
                onClick={() => setId(x.id)}
              >
                <strong>{x.title}</strong>
                <small>
                  {dayLabel(x.started)} · {modes[x.mode]} · {x.frames.length}{" "}
                  frames
                </small>
              </button>
            ))}
          </div>
          <Player key={chosen.id} session={chosen} />
        </div>
      ) : (
        <p>Finish a challenge to replay your changes here.</p>
      )}
    </>
  );
}
