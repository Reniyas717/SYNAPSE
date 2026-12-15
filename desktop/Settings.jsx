import { useState } from "react";
export default function Settings({ config, save }) {
  const [provider, pick] = useState(config.provider);
  return (
    <form
      className="settings"
      onSubmit={(e) => {
        e.preventDefault();
        save(Object.fromEntries(new FormData(e.target)));
      }}
    >
      <h2>Agent provider</h2>
      <p>
        Offline tools inspect code with built-in rules. Use Groq or a running
        Ollama server for model-generated answers.
      </p>
      <label>
        Provider
        <select
          name="provider"
          value={provider}
          onChange={(e) => pick(e.target.value)}
        >
          <option value="local">Offline tools</option>
          <option value="groq">Groq</option>
          <option value="ollama">Ollama · localhost</option>
        </select>
      </label>
      <label>
        Default model
        <input
          name="model"
          key={provider}
          defaultValue={provider === config.provider ? config.model : ""}
          placeholder={
            provider === "groq"
              ? "openai/gpt-oss-120b"
              : provider === "ollama"
                ? "qwen2.5-coder:7b"
                : "Built-in rules"
          }
        />
      </label>
      {provider === "groq" && (
        <>
          <label>
            API key
            <input
              type="password"
              autoComplete="off"
              name="apiKey"
              placeholder={
                config.hasKey ? "Configured · leave blank to keep" : "Groq key"
              }
            />
          </label>
          <p>
            Groq receives your request, conversation history and attached source
            files. Keys are encrypted by the operating system.
          </p>
          {config.hasKey && (
            <label>
              <input type="checkbox" name="forget" /> Forget saved key
            </label>
          )}
        </>
      )}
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
