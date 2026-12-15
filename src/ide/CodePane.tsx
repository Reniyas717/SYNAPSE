"use client";

import Editor from "@monaco-editor/react";
import { useEffect, useState } from "react";
import { languageOf } from "./files";

export default function CodePane({
  path,
  value,
  update,
}: {
  path: string;
  value: string;
  update: (code: string) => void;
}) {
  const [light, setLight] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setLight(root.dataset.theme === "light");
    const observer = new MutationObserver(sync);
    sync();
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  return (
    <Editor
      key={path}
      value={value}
      path={path}
      language={languageOf(path)}
      theme={light ? "light" : "vs-dark"}
      loading={
        <textarea
          aria-label={"Edit " + path}
          value={value}
          spellCheck={false}
          onChange={(event) => update(event.target.value)}
          style={{
            width: "100%",
            height: "100%",
            padding: 16,
            fontFamily: "var(--mono)",
            background: "var(--panel)",
            color: "var(--text)",
          }}
        />
      }
      onChange={(code) => update(code ?? "")}
      options={{
        ariaLabel: "Source editor for " + path,
        automaticLayout: true,
        minimap: { enabled: false },
        fontSize: 14,
        lineHeight: 23,
        scrollBeyondLastLine: false,
        padding: { top: 14, bottom: 14 },
        tabSize: 2,
        wordWrap: "on",
        lineNumbersMinChars: 3,
        fixedOverflowWidgets: true,
      }}
    />
  );
}
