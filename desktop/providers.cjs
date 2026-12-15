module.exports = (db, safeStorage) => {
  const catalog = require("./engine/catalog.cjs");
  const slot = (p) => (p === "groq" ? "secret" : "secret:" + p);
  const settings = () => {
    const current = db.get("settings", { provider: "local", model: "" });
    const models = { ...current.models, [current.provider]: current.model };
    const keys = Object.fromEntries(
      Object.entries(catalog)
        .filter(([, v]) => v.env)
        .map(([p, v]) => [p, !!(db.get(slot(p), null) || process.env[v.env])]),
    );
    return { ...current, models, keys, hasKey: keys[current.provider] };
  };
  const key = (p = "groq") => {
    if (!Object.hasOwn(catalog, p)) throw Error("Unknown provider");
    if (!catalog[p].env) return undefined;
    const encoded = db.get(slot(p), null);
    return encoded
      ? safeStorage.decryptString(Buffer.from(encoded, "base64"))
      : process.env[catalog[p].env];
  };
  function configure({
    provider,
    model,
    apiKey,
    forget,
    url = "",
    publicKey = "",
  }) {
    if (!Object.hasOwn(catalog, provider)) throw Error("Unknown provider");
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
    if (forget) db.set(slot(provider), null);
    else if (catalog[provider].env && apiKey?.trim()) {
      if (
        !safeStorage.isEncryptionAvailable() ||
        safeStorage.getSelectedStorageBackend?.() === "basic_text"
      )
        throw Error("OS secure storage unavailable");
      db.set(
        slot(provider),
        safeStorage.encryptString(apiKey.trim()).toString("base64"),
      );
    }
    db.set("settings", {
      provider,
      model: model.trim(),
      models: { ...settings().models, [provider]: model.trim() },
      url,
      publicKey,
    });
    return settings();
  }
  return { settings, key, configure };
};
