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
  function configure({
    provider,
    model,
    apiKey,
    forget,
    url = "",
    publicKey = "",
  }) {
    if (!["local", "groq", "ollama"].includes(provider))
      throw Error("Unknown provider");
    url = url.trim().replace(/\/$/, "");
    publicKey = publicKey.trim();
    if (url || publicKey) {
      if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) || !publicKey)
        throw Error("Supply both a Supabase project URL and its public key.");
      if (!publicKey.startsWith("sb_publishable_")) {
        let role;
        try {
          role = JSON.parse(
            Buffer.from(publicKey.split(".")[1], "base64url"),
          ).role;
        } catch {}
        if (role !== "anon")
          throw Error("Only publishable or anonymous client keys are allowed.");
      }
    }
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
    db.set("settings", { provider, model: model.trim(), url, publicKey });
    return settings();
  }
  return { settings, key, configure };
};
