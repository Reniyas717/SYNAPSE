import catalog from "./engine/catalog.cjs";
import { useState } from "react";
export default function Settings({ config, save, initial, openModels }) {
  const [provider, pick] = useState(initial || config.provider);
  return (
    <form
      className="settings"
      onSubmit={(e) => {
        e.preventDefault();
        save(Object.fromEntries(new FormData(e.target)));
      }}
    >
      <h2>Accounts and models</h2>
      <button type="button" className="outline" onClick={openModels}>
        Browse models and sign in
      </button>
      <details open={!!initial}>
        <summary>Advanced API settings</summary>
        <p>Optional API connections can incur separate charges.</p>
        <label>
          <input type="checkbox" name="defaultAPI" /> Use this connection for
          new threads
        </label>
        <label>
          Provider
          <select
            name="provider"
            value={provider}
            onChange={(e) => pick(e.target.value)}
          >
            {Object.entries(catalog).map(([id, c]) => (
              <option key={id} value={id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Default model
          <input
            name="model"
            key={provider}
            defaultValue={config.models?.[provider] || ""}
            placeholder={catalog[provider].model || "Built-in rules"}
            readOnly={provider === "local"}
          />
        </label>
        {catalog[provider].env && (
          <div key={provider}>
            <label>
              {catalog[provider].name} API key
              <input
                type="password"
                name="apiKey"
                autoComplete="off"
                placeholder={
                  config.keys?.[provider]
                    ? "Configured ? leave blank to keep"
                    : catalog[provider].env
                }
              />
            </label>
            <p>
              Keys are encrypted by the operating system. Attached files and
              conversation history are sent to the chosen provider.
            </p>
            {config.keys?.[provider] && (
              <label>
                <input type="checkbox" name="forget" /> Forget saved key for{" "}
                {catalog[provider].name}
              </label>
            )}
          </div>
        )}
      </details>
      <details>
        <summary>Optional web dashboard connection</summary>
        <p>
          Use your web project's public Supabase settings. Sync only runs when
          requested.
        </p>
        <label>
          Project URL
          <input
            type="url"
            name="url"
            defaultValue={config.url}
            placeholder="https://project.supabase.co"
          />
        </label>
        <label>
          Publishable key
          <input
            name="publicKey"
            defaultValue={config.publicKey}
            placeholder="sb_publishable_?"
          />
        </label>
      </details>
      <br />
      <button className="primary">Save settings</button>
    </form>
  );
}
