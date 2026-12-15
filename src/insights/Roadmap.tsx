import { ArrowUpRight, Check } from "lucide-react";
import { challenges } from "../ide/challenges";
import type { Practice, Session } from "./types";
import { retention } from "./retention";
import { dayLabel } from "./calendar";
import { metrics, percent } from "./metrics";
import s from "./insights.module.css";

export default function Roadmap({
  sessions,
  onPractice,
}: {
  sessions: Session[];
  onPractice: Practice;
}) {
  const now = Date.now();
  const steps = challenges
    .filter((c) => c.id !== "project")
    .map((c) => {
      const history = sessions.filter((x) => x.challengeId === c.id);
      const { step, due, attempts } = retention(history);
      const ready = due !== null && due <= now;
      const priority = ready
        ? 0
        : step === 3
          ? 4
          : due
            ? 3
            : history.length
              ? 1
              : 2;
      const reason = ready
        ? "Recall check due"
        : step === 3
          ? "Recall checks complete"
          : due
            ? "Next check on " +
              dayLabel(due) +
              " at " +
              new Date(due).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : history.length
              ? "Retry after a missed test"
              : "First attempt";
      return { c, step, due, attempts, priority, reason };
    })
    .sort((a, b) => a.priority - b.priority || (a.due ?? 0) - (b.due ?? 0));
  const recall = metrics(steps.flatMap((item) => item.attempts));
  return (
    <>
      <h1>Practice roadmap</h1>
      <p>
        Start with overdue checks, then revisit missed tests and try new topics.
        Each challenge opens in independent mode.
      </p>
      <section>
        <h2>{steps.filter((item) => item.priority === 0).length} due now</h2>
        <p>
          Pass again without AI after 1, 3 and 7 days. Late checks stay at least
          a day apart. Early practice won’t skip a check.
        </p>
        <p>
          {recall.count
            ? percent(recall.rate) +
              " recall pass rate across " +
              recall.count +
              " scheduled attempts."
            : "Your first pass starts the recall schedule."}
        </p>
        {steps.map(({ c, step, priority, reason }) => (
          <div key={c.id} className={s.task}>
            <div>
              <h3>{c.title}</h3>
              <p>{reason}</p>
            </div>
            <div
              className={s.checks}
              aria-label={step + " of 3 recall checks passed"}
            >
              {[1, 3, 7].map((day, i) => (
                <span key={day} data-done={step > i}>
                  {step > i && <Check size={13} />} Day {day}
                </span>
              ))}
            </div>
            <button onClick={() => onPractice(c.id)}>
              {priority === 0 ? "Take check" : "Practice"}
              <ArrowUpRight size={16} />
            </button>
          </div>
        ))}
      </section>
    </>
  );
}
