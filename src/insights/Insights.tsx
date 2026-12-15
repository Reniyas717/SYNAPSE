"use client";

import Progress from "./Progress";
import Replay from "./Replay";
import Research from "./Research";
import Roadmap from "./Roadmap";
import type { InsightsProps } from "./types";
import s from "./insights.module.css";

export default function Insights({
  view,
  sessions,
  onPractice,
  demo = false,
}: InsightsProps) {
  const history = [...sessions].sort((a, b) => b.ended - a.ended);
  const runs = history.filter((x) => x.challengeId !== "project");
  return (
    <div className={s.page}>
      {view === "progress" && (
        <Progress sessions={runs} onPractice={onPractice} />
      )}
      {view === "roadmap" && (
        <Roadmap sessions={runs} onPractice={onPractice} />
      )}
      {view === "research" && <Research sessions={runs} demo={demo} />}
      {view === "replay" && <Replay sessions={history} />}
    </div>
  );
}
