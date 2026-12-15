module.exports = {
  local: { name: "Offline tools", model: "" },
  groq: { name: "Groq", env: "GROQ_API_KEY", model: "openai/gpt-oss-120b" },
  codex: {
    name: "OpenAI · Codex",
    env: "OPENAI_API_KEY",
    model: "gpt-5.3-codex",
  },
  claude: {
    name: "Claude",
    env: "ANTHROPIC_API_KEY",
    model: "claude-sonnet-5-5",
  },
  gemini: { name: "Gemini", env: "GEMINI_API_KEY", model: "gemini-4-hydrogen" },
  ollama: { name: "Ollama", model: "qwen2.5-coder:7b" },
};
