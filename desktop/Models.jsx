import { DialogLayer, ExpandButton } from "./Layout";
import Usage from "./Usage";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import {
  Search,
  Check,
  RefreshCw,
  ChevronDown,
  X,
  LogIn,
  Star,
} from "lucide-react";
import { Console } from "./Native";
import catalog from "./engine/catalog.cjs";
import "./models.css";
const api = window.studio;
const names = {
  codex: "ChatGPT / Codex",
  claude: "Claude Code",
  gemini: "Google / Antigravity",
  groq: "Groq",
  ollama: "Ollama",
  local: "Offline",
};
const order = Object.keys(names);
const pretty = (id) =>
  id
    ? id
        .replace(/^gpt-/, "GPT-")
        .replace(/^gemini-/, "Gemini ")
        .replace("-hydrogen", " Hydrogen")
        .replace(
          /-(high|low|medium|xhigh|luna|astra|sol|terra)$/i,
          (_, suffix) => " " + suffix[0].toUpperCase() + suffix.slice(1),
        )
        .replace(
          /^(opus|sonnet|haiku)$/,
          (v) => "Claude " + v[0].toUpperCase() + v.slice(1),
        )
    : "Offline tools";
const identity = (o) => [o.provider, o.via, o.model].join("/");
export function Picker({ value, choose, config, close, settings }) {
  const [groups, set] = useState({}),
    [q, query] = useState(""),
    [login, sign] = useState(null),
    [filter, show] = useState(false);
  const [expanded, expand] = useState(null);
  const searching = !!q.trim() || filter;
  const [stars, star] = useState(() =>
    JSON.parse(localStorage.starModels || "[]"),
  );
  const ref = useRef(null);
  const [refreshed, mark] = useState({});
  const [picked, pick] = useState({});
  function load(refresh = false, only) {
    for (const id of only ? [only] : order) {
      mark((prev) => ({ ...prev, [id]: refresh }));
      set((prev) => ({ ...prev, [id]: null }));
      api
        .models(id, refresh)
        .then((rows) => set((prev) => ({ ...prev, [id]: rows })))
        .catch(() => set((prev) => ({ ...prev, [id]: [] })));
    }
  }
  useEffect(() => {
    load();
  }, []);
  function finish() {
    const name = login.name;
    sign(null);
    load(true, name);
  }
  function start(name) {
    sign({ id: crypto.randomUUID(), name, login: true, model: "" });
  }
  function keydown(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      if (login) finish();
      else close();
      return;
    }
    if (login || e.target.tagName === "SELECT") return;
    const buttons = [
      ...ref.current.querySelectorAll(
        ".providerToggle:not(:disabled),.modelLine>button:first-child:not(:disabled)",
      ),
    ];
    if (!buttons.length) return;
    if (e.key === "Enter" && e.target.tagName === "INPUT") {
      buttons[0].click();
      return;
    }
    if (["ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      const i = buttons.indexOf(document.activeElement);
      buttons[
        (i + (e.key === "ArrowDown" ? 1 : i < 0 ? 0 : -1) + buttons.length) %
          buttons.length
      ].focus();
    }
  }
  let matches = 0;
  const pending = order.some((id) => !groups[id]);
  return createPortal(
    <DialogLayer
      className="modelShade"
      label="Choose model"
      close={() => {
        if (!login) close();
      }}
    >
      <section
        ref={ref}
        className={
          "modelSheet" + (!login && !expanded && !searching ? " folded" : "")
        }
        onKeyDown={keydown}
      >
        {login ? (
          <>
            <div className="modelHeader">
              <strong>Sign in with {names[login.name]}</strong>
              <button onClick={finish}>Done · refresh</button>
            </div>
            <p>
              Complete the provider’s sign-in in your browser or follow its
              instructions below. Return here when finished.
            </p>
            <Console session={login} visible stop={finish} />
          </>
        ) : (
          <>
            <div className="modelHeader">
              <strong>Choose model</strong>
              <button
                title="Refresh models and usage"
                onClick={() => load(true)}
              >
                <RefreshCw />
              </button>
              <ExpandButton />
              <button title="Close models" onClick={close}>
                <X />
              </button>
            </div>
            <div className="modelSearch">
              <Search size={17} />
              <input
                autoFocus
                placeholder="Search providers and models"
                aria-label="Search providers and models"
                value={q}
                onChange={(e) => query(e.target.value)}
              />
              <button
                aria-pressed={filter}
                title="Favorites only"
                onClick={() => show(!filter)}
              >
                <Star />
              </button>
            </div>
            <div
              className="modelList"
              key={searching ? "results" : "providers"}
            >
              {order.map((id) => {
                const rows = groups[id];
                const visible = searching || expanded === id;
                const count = rows?.reduce(
                  (sum, row) => sum + row.models.length,
                  0,
                );
                const connected = rows?.some(
                  (row) => row.status === "Connected",
                );
                const status =
                  id === "local"
                    ? "Ready"
                    : connected
                      ? "Connected"
                      : rows?.[0]?.status;
                if (!searching) {
                  return (
                    <section key={id} className="providerSection">
                      <button
                        type="button"
                        className="providerToggle"
                        data-provider={id}
                        aria-expanded={visible}
                        disabled={!count}
                        onClick={(e) => {
                          const button = e.currentTarget;
                          expand(visible ? null : id);
                          requestAnimationFrame(() =>
                            button.scrollIntoView({ block: "nearest" }),
                          );
                        }}
                      >
                        <ChevronDown />
                        <strong>{names[id]}</strong>
                        {id === value.provider && (
                          <Check
                            className="currentProvider"
                            aria-label="Current provider"
                          />
                        )}
                        {count > 0 && id !== "local" && (
                          <span>
                            {count} {count === 1 ? "model" : "models"}
                          </span>
                        )}
                        <small
                          className={connected || id === "local" ? "ready" : ""}
                        >
                          {rows ? status || "Unavailable" : "Checking..."}
                        </small>
                      </button>
                      {visible && renderGroups(id)}
                    </section>
                  );
                }
                return renderGroups(id);
              })}
              {!pending && searching && !matches && (
                <p>
                  No matching models. Try another search or clear favorites.
                </p>
              )}
            </div>
            <div className="modelHint">
              {searching
                ? "Select a result or use the arrow keys and Enter."
                : "Open a provider to see its models and account options."}
            </div>
          </>
        )}
      </section>
    </DialogLayer>,
    document.body,
  );

  function renderGroups(id) {
    if (!groups[id]?.length)
      return (
        <div key={id} className="modelGroup">
          {names[id]}
          <small>{groups[id] ? "Unavailable" : "Checking…"}</small>
        </div>
      );
    return groups[id].map((group) => {
      const account = group.via === "account",
        ready = group.status === "Connected" || id === "local";
      const title = account
        ? names[id]
        : catalog[id].name + (catalog[id].env ? " API" : "");
      const models = group.models
        .map((model) => {
          const routes = group.routes?.[model] || [];
          const preferred = picked[model] ?? value.profile ?? "";
          return {
            model,
            provider: id,
            via: group.via,
            profile: routes.includes(preferred) ? preferred : routes[0] || "",
          };
        })
        .filter(
          (o) =>
            (!filter || stars.includes(identity(o))) &&
            [title, o.model, pretty(o.model)]
              .join(" ")
              .toLowerCase()
              .includes(q.trim().toLowerCase()),
        );
      if (!models.length) return null;
      matches += models.length;
      return (
        <section key={id + group.via} className="modelRoute">
          <div className="modelGroup">
            <b>
              {searching
                ? title
                : account
                  ? "Account sign-in"
                  : group.via === "api" && catalog[id].env
                    ? "API connection"
                    : title}
            </b>
            {account && (
              <button
                title="Sign in or change account"
                onClick={() => start(id)}
                disabled={group.status === "Install"}
              >
                <LogIn />
                {group.routes &&
                Object.values(group.routes).some((ids) => ids.some(Boolean))
                  ? group.defaultStatus === "Connected"
                    ? "Switch default"
                    : "Sign in to default"
                  : ready
                    ? "Switch account"
                    : group.status}
              </button>
            )}
            {!account && catalog[id].env && !ready && (
              <button onClick={() => settings(id)}>{group.status}</button>
            )}
            <small className={ready ? "ready" : ""}>
              {ready
                ? group.source === "Presets"
                  ? "Signed in · presets"
                  : group.status
                : group.source === "Presets"
                  ? "Suggested"
                  : group.status}
            </small>
          </div>
          {!searching &&
            ready &&
            account &&
            ["codex", "gemini"].includes(id) && (
              <Usage
                names={config.profileNames}
                group={group}
                refresh={refreshed[id]}
              />
            )}
          {ready && account && id === "claude" && (
            <div className="usageNote">
              Existing Claude Code sign-in · Quota unavailable
            </div>
          )}
          {ready && group.via === "api" && catalog[id].env && (
            <div className="usageNote">
              Configured API key · Quota unavailable
            </div>
          )}
          {models.map((o) => {
            const key = identity(o),
              pinned = stars.includes(key),
              selected =
                identity(value) === key && (value.profile || "") === o.profile;
            const routes = group.routes?.[o.model] || [];
            return (
              <div className="modelLine" key={key}>
                <button
                  aria-pressed={selected}
                  title={o.model}
                  disabled={group.status === "Install"}
                  data-model-provider={id}
                  data-route={group.via}
                  onClick={() => {
                    if (!ready && account) return start(id);
                    if (!ready && !account && catalog[id].env)
                      return settings(id);
                    choose(o);
                    close();
                  }}
                >
                  <span>{pretty(o.model)}</span>
                  {selected && <Check />}
                </button>
                {routes.length > 1 ? (
                  <select
                    aria-label={"Account for " + o.model}
                    value={o.profile}
                    onChange={(e) =>
                      pick({ ...picked, [o.model]: e.target.value })
                    }
                  >
                    {routes.map((id) => (
                      <option key={id} value={id}>
                        {id
                          ? config.profileNames?.[id] || "Unnamed account"
                          : "Default account"}
                      </option>
                    ))}
                  </select>
                ) : o.profile ? (
                  <small>
                    {config.profileNames?.[o.profile] || "Unnamed account"}
                  </small>
                ) : null}
                <button
                  title={pinned ? "Remove favorite" : "Favorite model"}
                  aria-pressed={pinned}
                  onClick={() => {
                    const next = pinned
                      ? stars.filter((k) => k !== key)
                      : [...stars, key];
                    star(next);
                    localStorage.starModels = JSON.stringify(next);
                  }}
                >
                  <Star />
                </button>
              </div>
            );
          })}
        </section>
      );
    });
  }
}
export default function ModelButton({
  value,
  config,
  choose,
  settings,
  disabled,
}) {
  const [open, toggle] = useState(false);
  const { provider, via } = value;
  const model =
    value.model ||
    (via === "account"
      ? "Account default"
      : config.models?.[provider] || catalog[provider].model);
  return (
    <>
      <button
        type="button"
        className="modelButton"
        disabled={disabled}
        aria-label="Choose model"
        onClick={() => toggle(true)}
      >
        <span>
          {via === "account" ? names[provider] : catalog[provider].name}
          {value.profile
            ? " · " +
              (config.profileNames?.[value.profile] || "Account unavailable")
            : ""}
        </span>
        {provider !== "local" && <b>{pretty(model)}</b>}
        <ChevronDown />
      </button>
      {open && (
        <Picker
          value={{ provider, via, model, profile: value.profile }}
          config={config}
          choose={choose}
          settings={(p) => {
            toggle(false);
            settings(p);
          }}
          close={() => toggle(false)}
        />
      )}
    </>
  );
}
