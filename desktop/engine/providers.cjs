"use strict";

const groqURL = "https://api.groq.com/openai/v1/chat/completions";
const ollamaURL = "http://127.0.0.1:11434/api/chat";

async function complete({ provider, apiKey, model, signal }, messages) {
  if (['codex','claude','gemini'].includes(provider)) return require('./cloud.cjs').cloud({provider,apiKey,model,signal},messages)
  const groq = provider === "groq";
  if (!groq && provider !== "ollama")
    throw Error("Choose Groq, Ollama, or local analysis.");
  if (groq && !apiKey?.trim())
    throw Error("Add a Groq key in settings or choose local analysis.");
  const headers = { "Content-Type": "application/json" };
  if (groq) headers.Authorization = "Bearer " + apiKey.trim();

  const options = groq
    ? {
        model: model?.trim() || "openai/gpt-oss-120b",
        temperature: 0.15,
        max_completion_tokens: 4096,
        response_format: { type: "json_object" },
      }
    : {
        model: model?.trim() || "qwen2.5-coder:7b",
        options: { temperature: 0.15, num_ctx: 16384, num_predict: 4096 },
        format: "json",
      };
  const timeout = AbortSignal.timeout(groq ? 60000 : 180000);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
  let result;
  try {
    const res = await fetch(groq ? groqURL : ollamaURL, {
      method: "POST",
      headers,
      redirect: "error",
      signal: combined,
      body: JSON.stringify({ ...options, stream: false, messages }),
    });
    if (!res.ok) {
      const reason =
        {
          401: "Check your Groq API key.",
          404: "Check the selected model and its availability.",
          413: "Reduce the selected file context.",
          429: "Rate limit reached. Try again later or use local analysis.",
        }[res.status] || "Check the model name and context size.";
      throw new ProviderError(
        provider + " returned HTTP " + res.status + ". " + reason,
      );
    }
    result = await res.json();
  } catch (error) {
    if (error instanceof ProviderError) throw error;
    if (signal?.aborted) throw Error("Agent stopped.");
    if (timeout.aborted)
      throw Error(
        "The model timed out. Reduce context or choose a smaller model.",
      );
    throw Error(
      groq
        ? "Could not reach Groq. Check your connection."
        : "Could not reach Ollama. Start Ollama at 127.0.0.1:11434 and install the selected model.",
    );
  }
  const choice = result?.choices?.[0];
  if (choice?.finish_reason === "length" || result?.done_reason === "length")
    throw Error("The response was cut short. Request a smaller change.");
  const output = groq ? choice?.message?.content : result?.message?.content;
  if (typeof output !== "string" || output.length > 100000)
    throw Error("No usable model response.");
  try {
    const data = JSON.parse(output);
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
  } catch {
    /* Never surface raw provider output in an error. */
  }
  throw Error(
    "The model returned invalid JSON. Retry with a JSON-capable model.",
  );
}

class ProviderError extends Error {}

module.exports = { complete };
