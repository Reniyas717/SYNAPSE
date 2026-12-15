import { useState } from "react";
import { Award, Circle, ArrowUpRight } from "lucide-react";
import { challenges } from "../ide/challenges";
import type { Session, Practice } from "./types";
import { practiceStreak, elapsed } from "./calendar";
import { metrics, compare, percent } from "./metrics";
import s from "./insights.module.css";

export default function Progress({
  sessions,
  onPractice,
}: {
  sessions: Session[];
  onPractice: Practice;
}) {
  const [selection, setSelection] = useState("");
  const streak = practiceStreak(
    sessions.map((x) => x.ended),
    Date.now(),
  );
  const xp = sessions.reduce(
    (sum, x) => sum + (x.passed ? 25 : 0) + (x.score !== undefined ? 10 : 0),
    0,
  );
  const stats = metrics(sessions);
  const badges = [
    ["First pass", stats.passed > 0],
    ["Three days running", streak >= 3],
    ["Solo solve", sessions.some((x) => x.mode === "control" && x.passed)],
    ["Viva ace", sessions.some((x) => (x.score ?? 0) >= 90)],
  ] as const;
  const groups = challenges
    .filter((x) => x.id !== "project")
    .map((c) => {
      const history = sessions.filter((x) => x.challengeId === c.id);
      return { c, history, ...compare(history) };
    });
  const current =
    groups.find((g) => g.c.id === selection) ??
    groups.find((g) => g.history.length) ??
    groups[0];
  const { solo, assisted, gap, c, history } = current;
  const recent = metrics(
    history.filter((x) => x.mode === "control").slice(0, 5),
  );
  return (
    <>
      <h1>Your progress</h1>
      <dl className={s.stats}>
        {[
          [xp + " XP", "Practice points"],
          [streak + " days", "Current streak"],
          [stats.passed + " / " + stats.count, "Runs passed"],
          [percent(stats.viva), "Average viva"],
        ].map(([v, k]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <div className={s.columns}>
        <section>
          <h2>Knowledge map</h2>
          <p>Select a topic to compare pass rates.</p>
          <div className={s.tree}>
            {groups.map(({ c, solo }) => (
              <button
                key={c.id}
                aria-pressed={c === current.c}
                onClick={() => setSelection(c.id)}
              >
                <strong>{c.topic}</strong>
                <span>
                  {solo.rate === null
                    ? "Untested"
                    : percent(solo.rate) + " solo"}
                </span>
              </button>
            ))}
          </div>
        </section>
        <section>
          <h2>{c.title}</h2>
          {[
            { name: "Independent", result: solo },
            { name: "AI available", result: assisted },
          ].map(({ name, result }) => (
            <div className={s.comparison} key={name}>
              <div className={s.row}>
                <span>
                  {name} · {result.count} runs
                </span>
                <b>{percent(result.rate)}</b>
              </div>
              <div className={s.bar}>
                <i style={{ width: percent(result.rate ?? 0) }} />
              </div>
            </div>
          ))}
          <p>
            {gap === null
              ? "Complete both modes to measure the gap."
              : gap === 0
                ? "Your pass rates are level."
                : "With AI available, you passed " +
                  Math.abs(gap) +
                  " percentage points " +
                  (gap > 0 ? "more" : "less") +
                  " often."}
          </p>
          <button onClick={() => onPractice(c.id)}>
            Practice independently <ArrowUpRight size={15} />
          </button>
        </section>
      </div>
      <section>
        <h2>ShadowCoder · {c.topic}</h2>
        <p>
          {recent.count && recent.time !== null
            ? "Your recent independent baseline is " +
              percent(recent.rate) +
              " passes in " +
              elapsed(recent.time) +
              " on average. Try to pass faster on your next attempt."
            : "Make an independent attempt to set a time and accuracy target."}
        </p>
        <p>
          This estimate uses up to five recent independent runs on this
          challenge. It cannot predict your next result.
        </p>
      </section>
      <section>
        <h2>Achievements</h2>
        <p>
          Earn 25 XP per pass and 10 XP per scored viva. A score of 90% unlocks
          Viva ace.
        </p>
        <div className={s.badges}>
          {badges.map(([name, earned]) => (
            <span key={name} data-done={earned}>
              {earned ? (
                <Award aria-label="Earned" size={17} />
              ) : (
                <Circle aria-label="Locked" size={14} />
              )}
              {name}
            </span>
          ))}
        </div>
      </section>
    </>
  );
}
