const catalog = require("./catalog.cjs");
function request(provider, key, model, turns) {
  const [system, ...history] = turns;
  const bearer = { Authorization: "Bearer " + key };
  if (provider === "codex")
    return {
      url: "https://api.openai.com/v1/responses",
      headers: bearer,
      body: {
        model,
        store: false,
        instructions: system.content,
        input: history,
        max_output_tokens: 12000,
      },
      read: (r) =>
        r.status === "incomplete"
          ? null
          : r.output
              ?.flatMap((x) => x.content || [])
              .filter((c) => c.type === "output_text")
              .map((c) => c.text)
              .join(""),
    };
  if (provider === "claude")
    return {
      url: "https://api.anthropic.com/v1/messages",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: {
        model,
        system: system.content,
        messages: history,
        max_tokens: 8192,
      },
      read: (r) =>
        r.stop_reason === "max_tokens"
          ? null
          : r.content
              ?.filter((c) => c.type === "text")
              .map((c) => c.text)
              .join(""),
    };
  if (provider === "gemini")
    return {
      url:
        "https://generativelanguage.googleapis.com/v1beta/models/" +
        encodeURIComponent(model.replace(/^models\//, "")) +
        ":generateContent",
      headers: { "x-goog-api-key": key },
      body: {
        systemInstruction: { parts: [{ text: system.content }] },
        contents: history.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
        generationConfig: {
          responseMimeType: "application/json",
          maxOutputTokens: 12000,
        },
      },
      read: (r) =>
        r.candidates?.[0]?.finishReason === "STOP"
          ? r.candidates[0].content?.parts
              ?.filter((p) => !p.thought)
              .map((p) => p.text)
              .join("")
          : null,
    };
  throw Error("Unsupported provider");
}
async function cloud({ provider, apiKey, model, signal }, messages) {
  const info = catalog[provider];
  if (!apiKey)
    throw Error(
      "Add a " + info.name + " API key in Settings or open the native CLI.",
    );
  const adapter = request(
    provider,
    apiKey,
    model?.trim() || info.model,
    messages,
  );
  const deadline = AbortSignal.timeout(150000);
  let res;
  try {
    res = await fetch(adapter.url, {
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/json", ...adapter.headers },
      body: JSON.stringify(adapter.body),
      signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
    });
  } catch {
    throw Error(
      signal?.aborted
        ? "Agent stopped."
        : deadline.aborted
          ? "Model timed out."
          : "Unable to reach " + info.name,
    );
  }
  if (!res.ok)
    throw Error(
      info.name +
        " returned HTTP " +
        res.status +
        ". " +
        ([401, 403].includes(res.status)
          ? "Check the key and account permissions."
          : res.status === 429
            ? "Check your quota or retry later."
            : "Check the selected model ID and context size."),
    );
  const text = adapter.read(await res.json());
  if (!text || text.length > 100000)
    throw Error("No complete answer. Try a smaller request.");
  try {
    const result = JSON.parse(
      text
        .trim()
        .replace(/^\x60{3}(?:json)?\s*/i, "")
        .replace(/\s*\x60{3}$/, ""),
    );
    if (result && typeof result === "object" && !Array.isArray(result))
      return result;
  } catch {}
  throw Error(
    "The provider returned an invalid action. No changes were applied.",
  );
}
module.exports = { cloud, request };
