"use client";
import { useEffect, useState } from "react";
import { Moon, Sun, LogOut } from "lucide-react";
import type { Session, InsightsProps } from "../insights/types";
import { cloud } from "../cloud";
import { samples } from "../sample";
import { Lab, type Attempt } from "../Lab";
import { Library } from "../Library";
import { Coach } from "../Coach";
import Access from "../Access";
import StudioHistory from "../desktop/StudioHistory";
import Insights from "../insights/Insights";
const tabs = ["practice", "progress", "roadmap", "replay", "research"] as const;
export default function Home() {
  const [student, user] = useState(""),
    [token, key] = useState<string>(),
    [login, show] = useState(false),
    [light, toggle] = useState(false);
  const [view, go] = useState<"practice" | InsightsProps["view"]>("practice");
  const [sessions, history] = useState<Session[]>([]),
    [attempt, start] = useState<Attempt>(),
    [notice, warn] = useState("");
  useEffect(() => {
    toggle(localStorage.theme === "light");
    const sub = cloud?.auth.onAuthStateChange((_, session) => {
      if (session) {
        user(session.user.id);
        key(session.access_token);
        show(false);
      } else if (_ === "SIGNED_OUT") {
        user("");
        key(undefined);
      }
    });
    return () => sub?.data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = light ? "light" : "dark";
  }, [light]);
  useEffect(() => {
    let alive = true;
    history([]);
    warn("");
    go("practice");
    start(undefined);
    if (student === "demo") {
      try {
        history(
          JSON.parse(localStorage.getItem("demo-history") || "null") ??
            samples(),
        );
      } catch {
        history(samples());
      }
    } else if (student)
      void cloud!
        .from("sessions")
        .select("payload")
        .order("created_at", { ascending: false })
        .limit(150)
        .then(({ data, error }) => {
          if (!alive) return;
          if (error) warn(error.message);
          else
            history((prev) => [
              ...prev,
              ...data
                .map((x) => x.payload as Session)
                .filter((s) => !prev.some((p) => p.id === s.id)),
            ]);
        });
    return () => {
      alive = false;
    };
  }, [student]);
  function save(s: Session) {
    const next = [s, ...sessions].slice(0, 150);
    history(next);
    if (student === "demo") {
      try {
        localStorage.setItem("demo-history", JSON.stringify(next));
      } catch {
        warn("Device storage full. This attempt is only in memory.");
      }
    } else
      void cloud!
        .from("sessions")
        .insert({ id: s.id, payload: s })
        .then(({ error }) => {
          if (error) warn("Could not sync this attempt. " + error.message);
        });
  }
  return (
    <>
      <header className="top">
        <div className="brand">
          <svg width="30" height="30" viewBox="0 0 40 40">
            <path
              fill="var(--accent)"
              d="M1 18 16 3h23L24 18zm0 19 15-15h23L24 37z"
            />
          </svg>
          Synapse
        </div>
        {student && !attempt && (
          <nav>
            {tabs.map((t) => (
              <button
                key={t}
                aria-current={view === t ? "page" : undefined}
                onClick={() => go(t)}
              >
                {t}
              </button>
            ))}
          </nav>
        )}
        <div className="actions">
          {student === "demo" && <small>DEMO</small>}
          <button
            aria-label="Toggle theme"
            onClick={() => {
              localStorage.theme = light ? "dark" : "light";
              toggle(!light);
            }}
          >
            {light ? <Moon /> : <Sun />}
          </button>
          {!student ? (
            <button onClick={() => show(true)}>Sign in</button>
          ) : (
            !attempt && (
              <button
                aria-label="Sign out"
                onClick={() => {
                  if (student === "demo") user("");
                  else void cloud?.auth.signOut();
                }}
              >
                <LogOut />
              </button>
            )
          )}
        </div>
      </header>
      {notice && <p role="alert">{notice}</p>}
      {!student ? (
        <Access
          login={login}
          close={() => show(false)}
          demo={() => {
            show(false);
            user("demo");
          }}
        />
      ) : attempt ? (
        <Lab
          attempt={attempt}
          student={student}
          token={token}
          save={save}
          exit={() => start(undefined)}
        />
      ) : (
        <main className="wrap dashboard">
          {view === "practice" ? (
            <Library student={student} sessions={sessions} start={start} />
          ) : (
            <Insights
              sessions={sessions}
              demo={student === "demo"}
              view={view}
              onPractice={(id) => start({ id, mode: "control" })}
            />
          )}
          {view === "progress" && <StudioHistory key={student} student={student} />}
          {view === "roadmap" && <Coach token={token} sessions={sessions} />}
        </main>
      )}
    </>
  );
}
