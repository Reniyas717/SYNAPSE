module.exports = (db, safeStorage) => {
  const settings = () => ({
    ...db.get("settings", { provider: "local", model: "" }),
    hasKey: !!(db.get("secret", null) || process.env.GROQ_API_KEY),
  });
  const key = () => {
    const encoded = db.get("secret", null);
    return encoded
      ? safeStorage.decryptString(Buffer.from(encoded, "base64"))
      : process.env.GROQ_API_KEY;
  };
  function configure({ provider, model, apiKey, forget }) {
    if (!["local", "groq", "ollama"].includes(provider))
      throw Error("Unknown provider");
    if (forget) db.set("secret", null);
    else if (apiKey?.trim()) {
      if (
        !safeStorage.isEncryptionAvailable() ||
        safeStorage.getSelectedStorageBackend?.() === "basic_text"
      )
        throw Error("OS secure storage unavailable");
      db.set(
        "secret",
        safeStorage.encryptString(apiKey.trim()).toString("base64"),
      );
    }
    db.set("settings", { provider, model: model.trim() });
    return settings();
  }
  return { settings, key, configure };
};
