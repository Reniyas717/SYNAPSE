import { useState } from "react";
import { cloud } from "./cloud";
import { Orbit } from "./Orbit";
import { Trace } from "./Trace";
import { ArrowUpRight, X } from "lucide-react";
export default function Access({
  demo,
  login,
  close,
}: {
  demo: () => void;
  login: boolean;
  close: () => void;
}) {
  const [signup, set] = useState(false),
    [msg, status] = useState("");
  return (
    <main className="wrap">
      <section className="hero">
        <article>
          <small>STUDENT PROGRAMMING LAB</small>
          <h1>
            Can you explain
            <br />
            your code<span>?</span>
          </h1>
          <p>
            Solve a challenge, run the tests, then defend your solution in a
            spoken viva. Come back later and try it without hints.
          </p>
          <div className="actions">
            <button className="primary" onClick={demo}>
              Explore demo <ArrowUpRight />
            </button>
            <a href="#trace">Try binary search ↓</a>
          </div>
        </article>
        <Orbit />
      </section>
      <Trace />
      {login && (
        <dialog
          open
          aria-label="Student access"
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
          }}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!cloud) return;
              const data = new FormData(e.currentTarget);
              const creds = {
                email: String(data.get("email")),
                password: String(data.get("password")),
              };
              status("Connecting…");
              try {
                const { error } = signup
                  ? await cloud.auth.signUp(creds)
                  : await cloud.auth.signInWithPassword(creds);
                status(
                  error?.message ??
                    (signup
                      ? "Check your inbox to confirm your email."
                      : "Signed in"),
                );
              } catch {
                status("Connection failed. Try again.");
              }
            }}
          >
            <button
              type="button"
              aria-label="Close"
              onClick={close}
              style={{ float: "right" }}
            >
              <X />
            </button>
            <h2>{signup ? "Join Synapse" : "Sign in"}</h2>
            {cloud ? (
              <>
                <label>
                  Email
                  <input autoFocus required type="email" name="email" />
                </label>
                <label>
                  Password
                  <input
                    required
                    minLength={8}
                    name="password"
                    type="password"
                  />
                </label>
                <button className="primary">
                  {signup ? "Create account" : "Sign in"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    set(!signup);
                    status("");
                  }}
                >
                  {signup ? "Back to sign in" : "Create account"}
                </button>
              </>
            ) : (
              <p>
                Cloud sign-in needs Supabase configuration. You can explore the
                local demo now.
              </p>
            )}
            <p role="status">{msg}</p>
            <button type="button" onClick={demo}>
              Explore demo
            </button>
          </form>
        </dialog>
      )}
    </main>
  );
}
