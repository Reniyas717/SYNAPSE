import { useEffect, useRef, useState } from "react";
import { practice } from "./practice";
import {
  VIVA_LENGTH,
  type Exchange,
  type MentorRequest,
  type PanelProps,
} from "./protocol";

type Turn = Exchange & { local: boolean; score: number | null };

export function useSession(props: PanelProps, viva: boolean) {
  const [history, setHistory] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [warning, setWarning] = useState("");
  const pending = useRef<AbortController | null>(null);
  const snapshot = useRef("");
  const done = viva && history.length > VIVA_LENGTH;

  useEffect(() => () => pending.current?.abort(), []);

  function reset() {
    pending.current?.abort();
    pending.current = null;
    setWarning("");
    setBusy(false);
    setHistory([]);
  }

  async function send(input: string) {
    if (pending.current || done || props.mode === "control" || !input.trim())
      return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    if (!viva || !history.length) snapshot.current = props.code.slice(0, 8000);
    const request: MentorRequest = {
      task: props.task.slice(0, 1600),
      code: snapshot.current,
      history: history
        .slice(-4)
        .map(({ question, reply }) => ({ question, reply })),
      mode: props.mode,
      kind: viva ? "viva" : "hint",
      input,
    };
    let reply = practice(request);
    let score: number | null = null;
    let local = true;
    if (props.token) {
      try {
        const response = await fetch("/api/mentor", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + props.token,
          },
          body: JSON.stringify(request),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(String(response.status));
        const result = await response.json();
        reply = result.reply;
        score = result.score;
        local = false;
        setWarning("");
      } catch (error) {
        if (controller.signal.aborted) return;
        setWarning(
          error instanceof Error && error.message === "429"
            ? "Rate limit reached. Using local prompts."
            : "Groq unavailable. Using local prompts.",
        );
      }
    }
    if (controller.signal.aborted) return;
    pending.current = null;
    setHistory([...history, { question: input, reply, local, score }]);
    setBusy(false);
    if (score !== null) props.onScore(score);
    if (!viva) props.onHint();
  }

  return { history, busy, warning, done, send, reset };
}
