"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  ChevronRight,
  Headphones,
  Mic,
  RotateCcw,
  Square,
  Volume2,
} from "lucide-react";
import { MAX_INPUT, VIVA_LENGTH, type PanelProps } from "./protocol";
import { useSession } from "./useSession";
import { useSpeech } from "./useSpeech";
import s from "./Panel.module.css";

function Conversation(props: PanelProps) {
  const [viva, setViva] = useState(false);
  const [input, setInput] = useState("");
  const scroll = useRef<HTMLDivElement>(null);
  const mentor = useSession(props, false);
  const exam = useSession(props, true);
  const session = viva ? exam : mentor;
  const { history, busy, done, warning } = session;
  const speech = useSpeech((text) =>
    setInput((value) => (value + " " + text).trim().slice(0, MAX_INPUT)),
  );
  const start = viva && !history.length;
  const latest = history.at(-1);
  const title = viva ? "Viva" : "Mentor";
  const adaptive = props.mode === "adaptive";

  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [history, busy]);

  function switchTo(next: boolean) {
    speech.stop();
    setInput("");
    setViva(next);
  }

  function submit(text: string) {
    if (busy || !text.trim()) return;
    speech.stop();
    setInput("");
    void session.send(text.trim());
  }

  if (props.mode === "control") {
    return (
      <section className={s.panel}>
        <div className={s.body}>
          <div className={s.label}>Control session</div>
          <h3>Independent attempt</h3>
          <p>
            Hints and the oral exam are paused for this run. Try a small
            example, then verify it in the editor.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Coding support" className={s.panel}>
      <div className={s.tabs}>
        <button aria-pressed={!viva} onClick={() => switchTo(false)}>
          Mentor
        </button>
        <button aria-pressed={viva} onClick={() => switchTo(true)}>
          <Headphones size={15} /> Viva
        </button>
        <button
          aria-label={"Reset " + title}
          title={"Reset " + title}
          onClick={() => {
            switchTo(viva);
            session.reset();
          }}
        >
          <RotateCcw size={15} />
        </button>
      </div>
      <div
        className={s.body}
        ref={scroll}
        role="log"
        aria-label={title + " conversation"}
      >
        {!history.length && !busy && (
          <>
            <div className={s.label}>
              <strong>{viva ? "03 questions" : props.mode}</strong> /{" "}
              {props.token ? "Groq" : "Practice"}
            </div>
            <h3>
              {viva
                ? "Walk through your code"
                : adaptive
                  ? "Where are you stuck?"
                  : "Ask about your code"}
            </h3>
            <p>
              {viva
                ? "Explain a decision, trace an example and defend an edge case. Your code is frozen for this interview."
                : adaptive
                  ? "Start with your own approach. Each hint gets more specific as you work."
                  : "Request a review, an explanation or a worked solution."}
            </p>
            {!viva &&
              (adaptive
                ? ["Give me a first hint", "Suggest a boundary test"]
                : ["Review my approach", "Show a worked solution"]
              ).map((text) => (
                <button
                  className={s.action}
                  key={text}
                  onClick={() => submit(text)}
                >
                  {text}
                  <ChevronRight size={14} />
                </button>
              ))}
          </>
        )}
        {history.map((item, index) => (
          <div key={index}>
            {(!viva || index > 0) && (
              <div className={s.question}>{item.question}</div>
            )}
            <div className={s.label}>
              <strong>
                {viva
                  ? index < VIVA_LENGTH
                    ? "Question " + (index + 1)
                    : "Review"
                  : title}
              </strong>
              {item.local && " / Practice"}
              {item.score !== null && " / " + item.score + " of 100"}
            </div>
            <div className={s.reply}>
              {item.reply.split("```").map((part, i) =>
                i % 2 ? (
                  <pre key={i}>
                    <code>{part.replace(/^\w*\n/, "")}</code>
                  </pre>
                ) : (
                  <span key={i}>{part}</span>
                ),
              )}
            </div>
          </div>
        ))}
        {busy && <div className={s.label}>Reading your submission…</div>}
      </div>
      <div className={s.composer}>
        {!done && !start && (
          <textarea
            rows={2}
            aria-label={viva ? "Your answer" : "Your question"}
            placeholder={
              viva
                ? "Type or dictate your answer"
                : "Ask about the current file"
            }
            value={input}
            maxLength={MAX_INPUT}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                submit(input);
              }
            }}
          />
        )}
        <div className={s.tools}>
          {latest && (
            <button
              aria-label="Read reply aloud"
              title="Read reply aloud"
              aria-pressed={speech.speaking}
              onClick={() => speech.read(latest.reply)}
            >
              {speech.speaking ? <Square size={16} /> : <Volume2 size={16} />}
            </button>
          )}
          {!start && !done && (
            <button
              aria-label="Dictate"
              title="Dictate with browser speech recognition"
              aria-pressed={speech.listening}
              onClick={speech.dictate}
            >
              {speech.listening ? <Square size={16} /> : <Mic size={16} />}
              {speech.listening && "Listening"}
            </button>
          )}
          {done ? (
            <button
              className={s.submit}
              onClick={() => {
                speech.stop();
                session.reset();
              }}
            >
              Try again
            </button>
          ) : (
            <button
              className={s.submit}
              disabled={busy || (start ? !props.code.trim() : !input.trim())}
              onClick={() => submit(start ? "Begin my viva" : input)}
            >
              {start ? "Begin viva" : viva ? "Answer" : "Ask"}{" "}
              <ArrowUp size={14} />
            </button>
          )}
        </div>
        <small role="status">
          {speech.notice ||
            warning ||
            (start && !props.code.trim()
              ? "Write some code first."
              : props.token
                ? "Sends up to 8,000 characters of code to Groq. Omit secrets."
                : "Local practice uses preset prompts. Sign in for AI feedback and grading.")}
        </small>
      </div>
    </section>
  );
}

export default function Panel(props: PanelProps) {
  return <Conversation key={props.mode + props.task} {...props} />;
}
