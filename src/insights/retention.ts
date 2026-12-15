import type { Session } from "./types";

const delays = [1, 3, 7];
const day = 86400000;

// One successful independent attempt per checkpoint, spaced from the first pass.
// Late attempts never earn multiple checkpoints. A missed answer stays due.
export function retention(sessions: Session[]) {
  const timeline = [...sessions].sort((a, b) => a.ended - b.ended);
  const first = timeline.find((s) => s.passed);
  if (!first) return { step: 0, due: null, attempts: [] as Session[] };
  let step = 0;
  let due = first.ended + day;
  const attempts: Session[] = [];
  for (const s of timeline) {
    if (s.mode !== "control" || s.started < due) continue;
    attempts.push(s);
    if (s.passed) {
      step++;
      if (step === delays.length) break;
      due = Math.max(first.ended + delays[step] * day, s.ended + day);
    }
  }
  return { step, due: step === delays.length ? null : due, attempts };
}
