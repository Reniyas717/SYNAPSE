import { seconds } from "./metrics";
import type { Session } from "./types";

function cell(value: string | number | boolean) {
  const raw = String(value);
  const text = /^[\s]*[=+@-]/.test(raw) ? "'" + raw : raw;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function sessionCsv(sessions: Session[], demo: boolean) {
  const rows = sessions.map((s) => [
    demo ? "demo" : "practice",
    s.challengeId,
    s.title,
    s.concept,
    s.mode,
    new Date(s.started).toISOString(),
    new Date(s.ended).toISOString(),
    seconds(s),
    s.passed,
    s.hints,
    s.score ?? "",
  ]);
  const header =
    "source,challenge_id,title,concept,mode,started_utc,ended_utc,seconds,passed,hints,viva_percent";
  return [header, ...rows.map((row) => row.map(cell).join(","))].join("\r\n");
}

export function download(sessions: Session[], demo: boolean) {
  const csv = new Blob(["\uFEFF", sessionCsv(sessions, demo)], {
    type: "text/csv;charset=utf-8",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(csv);
  link.download = "synapse-" + (demo ? "demo" : "study") + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
