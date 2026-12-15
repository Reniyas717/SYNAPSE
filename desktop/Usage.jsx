import { useState, useEffect } from "react";
const date = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});
function Account({ provider, profile, names, refresh }) {
  const [data, set] = useState();
  useEffect(() => {
    let active = true;
    function load(force) {
      window.studio
        .usage(provider, profile, force)
        .then((q) => {
          if (active) set(q);
        })
        .catch(() => {
          if (active) set(null);
        });
    }
    load(refresh);
    const timer = setInterval(() => load(false), 65000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [provider, profile, names, refresh]);
  const source =
    provider === "gemini"
      ? "Antigravity"
      : profile
        ? names?.[profile] || "Unnamed account"
        : "Default Codex";
  return (
    <div className="usageRow">
      <div title={data?.at ? "Checked " + date.format(data.at) : source}>
        {source}
        {data?.plan && <small>{data.plan}</small>}
      </div>
      {data?.windows?.length ? (
        data.windows.map(({ label, remaining, reset }, i) => (
          <div className="usageWindow" key={i}>
            <div>
              <b>{label}</b>
              <progress
                max="100"
                value={remaining}
                aria-label={source + " " + label + " remaining"}
              />
              <strong>{remaining}% left</strong>
            </div>
            <small>
              {reset ? "Resets " + date.format(reset) : "Reset unavailable"}
            </small>
          </div>
        ))
      ) : (
        <small>
          {data === undefined ? "Loading usage…" : "Usage unavailable"}
        </small>
      )}
    </div>
  );
}
export default function Usage({ group, names, refresh }) {
  const profiles = group.routes
    ? [...new Set(Object.values(group.routes).flat())].sort()
    : [""];
  return (
    <details className="usageBlock" open>
      <summary>Usage · Existing sign-ins on this PC</summary>
      {profiles.map((p) => (
        <Account
          key={p}
          provider={group.provider}
          profile={p}
          names={names}
          refresh={refresh}
        />
      ))}
    </details>
  );
}
