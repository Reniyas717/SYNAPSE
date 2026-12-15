"use strict";
const { policy } = require("./policy.cjs");
const { selection, preview, inspect } = require("./context.cjs");
const { complete } = require("./providers.cjs");
const { offline } = require("./local.cjs");
const { proposal } = require("./proposals.cjs");

function transcript(history) {
  if (!Array.isArray(history))
    throw Error("Expected a list of previous messages.");
  return history.slice(-10).map((turn) => {
    if (
      !["user", "assistant"].includes(turn?.role) ||
      typeof turn.content !== "string"
    )
      throw Error("Invalid conversation history.");
    return { role: turn.role, content: turn.content.slice(0, 1400) };
  });
}

async function run(request, onEvent = () => {}) {
  const { role, mode, prompt, provider, signal } = request;
  signal?.throwIfAborted();
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 12000)
    throw Error("Enter a request up to 12,000 characters.");
  const files = selection(request.files ?? []);
  const history = transcript(request.history ?? []);
  const rights = policy(role, mode, history);
  onEvent(
    "Inspecting " +
      files.size +
      " selected file" +
      (files.size === 1 ? "" : "s"),
  );
  if (provider === "local")
    return proposal(
      offline({ role, prompt, history }, files, rights),
      files,
      rights,
    );

  const messages = [
    { role: "system", content: rights.instructions },
    ...history,
    {
      role: "user",
      content: JSON.stringify({ prompt, files: preview(files) }),
    },
  ];
  const tools = 3;
  for (let step = 0; step <= tools; step++) {
    signal?.throwIfAborted();
    onEvent("Waiting for " + provider + " · turn " + (step + 1));
    const response = await (request.via==="account"?require("./accounts.cjs").accountTurn:complete)(request, messages);
    signal?.throwIfAborted();
    if (!response.tool || response.tool === "final")
      return proposal(response, files, rights);
    if (step === tools) break;
    const observation = inspect(files, response);
    onEvent(
      observation.error
        ? "Tool request denied"
        : response.tool === "read"
          ? "Read " + response.path
          : "Searched selected text",
    );
    messages.push(
      { role: "assistant", content: JSON.stringify(response).slice(0, 1200) },
      {
        role: "user",
        content: JSON.stringify({
          observation,
          remainingTools: tools - step - 1,
          instruction:
            step === tools - 1
              ? "Finish now with a JSON reply."
              : "Continue or finish.",
        }),
      },
    );
  }
  throw Error("Reached the inspection limit. Ask for a narrower change.");
}

module.exports = { run };
