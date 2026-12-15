import type { Session } from "./types";

export const modes = {
  control: "Independent",
  adaptive: "Adaptive",
  unrestricted: "Unrestricted",
};

export const modeKeys = Object.keys(modes) as Session["mode"][];

export function mean(values: number[]) {
  return values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : null;
}

export function percent(value: number | null) {
  return value === null ? "—" : Math.round(value) + "%";
}

export function seconds(session: Session) {
  return Math.max(0, session.ended - session.started) / 1000;
}

export function metrics(sessions: Session[]) {
  const vivas = sessions.flatMap((s) =>
    s.score === undefined ? [] : [s.score],
  );
  return {
    count: sessions.length,
    passed: sessions.filter((s) => s.passed).length,
    rate: mean(sessions.map((s) => (s.passed ? 100 : 0))),
    time: mean(sessions.map(seconds)),
    hints: mean(sessions.map((s) => s.hints)),
    viva: mean(vivas),
    vivas: vivas.length,
  };
}

export function compare(sessions: Session[]) {
  const solo = metrics(sessions.filter((s) => s.mode === "control"));
  const assisted = metrics(sessions.filter((s) => s.mode !== "control"));
  const gap =
    solo.rate === null || assisted.rate === null
      ? null
      : Math.round(assisted.rate - solo.rate);
  return { solo, assisted, gap };
}

export function groupByConcept(sessions: Session[]) {
  const groups = new Map<string, Session[]>();
  for (const s of sessions) {
    const group = groups.get(s.concept) ?? [];
    group.push(s);
    groups.set(s.concept, group);
  }
  return Array.from(groups, ([name, items]) => ({
    name,
    items,
    ...compare(items),
  })).sort((a, b) => a.name.localeCompare(b.name));
}
