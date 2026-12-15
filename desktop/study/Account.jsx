import React, { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { CloudUpload, LogOut } from "lucide-react";
import { summaries } from "../../src/desktop/metrics";

let client, connected;
async function connect() {
  const { url, key } = await window.studio.cloud();
  if (!url || !key) return null;
  if (connected !== url + key) {
    client?.auth.stopAutoRefresh();
    client = null;
    connected = url + key;
  }
  client ??= createClient(url, key, {
    auth: { detectSessionInUrl: false, persistSession: true },
  });
  return client;
}

export default function Account({ sessions }) {
  const [db, configure] = useState(undefined);
  const [user, identify] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, notify] = useState("");
  useEffect(() => {
    let active = true,
      sub;
    connect()
      .then((connection) => {
        if (!active) return;
        configure(connection);
        sub = connection?.auth.onAuthStateChange((_, session) =>
          identify(session?.user || null),
        );
      })
      .catch(() => {
        if (active) configure(null);
      });
    return () => {
      active = false;
      sub?.data.subscription.unsubscribe();
    };
  }, []);
  async function run(task) {
    if (busy) return;
    setBusy(true);
    notify("");
    try {
      await task();
    } catch (e) {
      notify(e?.message || "Connection failed. Try again later.");
    } finally {
      setBusy(false);
    }
  }
  async function signIn(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await run(async () => {
      const { error } = await db.auth.signInWithPassword({
        email: String(form.get("email")).trim(),
        password: String(form.get("password")),
      });
      if (error) throw error;
    });
  }
  async function sync() {
    const rows = summaries(sessions);
    const { error } = await db.from("studio_metrics").upsert(
      rows.map((row) => ({ ...row, student: user.id })),
      { onConflict: "student,id" },
    );
    if (error) throw error;
    notify("Synced " + rows.length + " sessions. Refresh Progress on the web.");
  }
  return (
    <section>
      <h3>Web dashboard</h3>
      {db === undefined ? (
        <p>Checking account settings…</p>
      ) : !db ? (
        <p>
          Cloud access is unconfigured. Export a summary and import it in
          Progress on the web.
        </p>
      ) : user ? (
        <>
          <p>
            Signed in as {user.email}. Sync sends up to 1,000 sessions from this
            workspace to your account, including activity before sign-in.
          </p>
          <div className="studyRow">
            <button
              disabled={busy || !sessions.length}
              onClick={() => run(sync)}
            >
              <CloudUpload size={15} />
              Sync now
            </button>
            <button
              disabled={busy}
              onClick={() =>
                run(async () => {
                  const { error } = await db.auth.signOut({ scope: "local" });
                  if (error) throw error;
                })
              }
            >
              <LogOut size={15} />
              Sign out
            </button>
          </div>
        </>
      ) : (
        <>
          <p>
            Sign in with your Synapse web account. Sync runs only when you
            request it.
          </p>
          <form className="studyRow" onSubmit={signIn}>
            <input
              name="email"
              type="email"
              autoComplete="username"
              required
              aria-label="Email"
              placeholder="Email"
            />
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              aria-label="Password"
              placeholder="Password"
            />
            <button disabled={busy}>Sign in</button>
          </form>
        </>
      )}
      <div role="status">{busy ? "Working…" : notice}</div>
    </section>
  );
}
