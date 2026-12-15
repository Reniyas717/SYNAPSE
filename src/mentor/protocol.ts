export type Mode = "adaptive" | "unrestricted" | "control";

export type PanelProps = {
  code: string;
  task: string;
  mode: Mode;
  token?: string;
  onHint: () => void;
  onScore: (score: number) => void;
};

export type Exchange = { question: string; reply: string };
export type MentorRequest = {
  mode: Exclude<Mode, "control">;
  kind: "hint" | "viva";
  task: string;
  code: string;
  history: Exchange[];
  input: string;
};

export const VIVA_LENGTH = 3;
export const MAX_INPUT = 1500;

function fits(value: unknown, limit: number): value is string {
  return typeof value === "string" && value.length <= limit;
}

export function isRequest(value: unknown): value is MentorRequest {
  if (!value || typeof value !== "object") return false;
  const data = value as Record<string, unknown>;
  return (
    (data.mode === "adaptive" || data.mode === "unrestricted") &&
    (data.kind === "hint" || data.kind === "viva") &&
    fits(data.task, 1600) &&
    fits(data.code, 8000) &&
    fits(data.input, MAX_INPUT) &&
    Boolean(data.input.trim()) &&
    Array.isArray(data.history) &&
    data.history.length <= (data.kind === "viva" ? VIVA_LENGTH : 4) &&
    data.history.every(
      (turn) =>
        turn && fits(turn.question, MAX_INPUT) && fits(turn.reply, 3000),
    )
  );
}
