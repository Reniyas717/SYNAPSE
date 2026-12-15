export const modes = ["build", "learn", "research", "ghost"] as const;
export type Metric = {
  id: string;
  day: string;
  mode: (typeof modes)[number];
  seconds: number;
  edits: number;
  topics: number;
  score: number | null;
};

type Attempt = Pick<Metric, "id" | "mode" | "edits"> & {
  started: number;
  ended: number;
  concepts: string[];
  score?: number;
};

const format = "synapse.studio.v1";
const limit = 1000;
const validCount = (n: unknown) =>
  typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 2147483647;

function readMetric(row: unknown): Metric {
  const { id, day, mode, seconds, edits, topics, score } = (row ||
    {}) as Metric;
  if (
    typeof id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      id,
    ) ||
    typeof day !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
    !Number.isFinite(Date.parse(day)) ||
    new Date(day).toISOString().slice(0, 10) !== day ||
    !modes.includes(mode) ||
    ![seconds, edits, topics].every(validCount) ||
    (score !== null && (!validCount(score) || score > 100))
  )
    throw Error("Invalid session in the desktop export.");
  return { id: id.toLowerCase(), day, mode, seconds, edits, topics, score };
}

export function summaries(attempts: Attempt[]): Metric[] {
  return attempts.slice(0, limit).map((a) =>
    readMetric({
      id: a.id,
      day: new Date(a.ended).toISOString().slice(0, 10),
      mode: a.mode,
      seconds: Math.round((a.ended - a.started) / 1000),
      edits: a.edits,
      topics: new Set(a.concepts).size,
      score: a.score == null ? null : Math.round(a.score),
    }),
  );
}

export function serialize(metrics: Metric[]) {
  return JSON.stringify({
    format,
    rows: metrics.slice(0, limit).map(readMetric),
  });
}

export function parseMetrics(text: string): Metric[] {
  if (text.length > 512000) throw Error("This file exceeds 500 KB.");
  const payload = JSON.parse(text);
  if (
    payload?.format !== format ||
    !Array.isArray(payload.rows) ||
    payload.rows.length > limit
  )
    throw Error("Choose a Synapse desktop summary.");
  return mergeMetrics(payload.rows.map(readMetric), []);
}

export function mergeMetrics(primary: Metric[], secondary: Metric[]) {
  const byId = new Map([...secondary, ...primary].map((m) => [m.id, m]));
  return [...byId.values()]
    .sort((a, b) => b.day.localeCompare(a.day))
    .slice(0, limit);
}
