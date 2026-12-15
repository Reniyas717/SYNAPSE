import { useLayoutEffect } from "react";
import { editor } from "./monaco";
import "../../node_modules/monaco-editor/esm/vs/base/browser/ui/codicons/codicon/codicon.css";

export function useTheme() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const sync = () => {
      const light = root.dataset.theme === "light";
      const color = getComputedStyle(root);
      const bg = color.getPropertyValue("--bg").trim();
      const text = color.getPropertyValue("--text").trim();
      const name = light ? "synapse-light" : "synapse-dark";
      editor.defineTheme(name, {
        base: light ? "vs" : "vs-dark",
        inherit: true,
        colors: {
          "editor.background": bg,
          "editor.foreground": text,
          "editorGutter.background": bg,
          "editor.lineHighlightBackground": light ? "#2222220A" : "#FFFFFF08",
          "editorLineNumber.foreground": light ? "#777871" : "#85877e",
          "editorCursor.foreground": light ? "#9C4A00" : "#FFB345",
          "editor.selectionBackground": light ? "#DB990F45" : "#FFB34530",
          "editor.inactiveSelectionBackground": light
            ? "#DB990F25"
            : "#FFB34518",
        },
        rules: [
          { token: "keyword", foreground: light ? "9F4900" : "FFB554" },
          { token: "string", foreground: light ? "256747" : "A7D7A3" },
          { token: "number", foreground: light ? "16688B" : "8ECDE7" },
          {
            token: "comment",
            foreground: light ? "656B5D" : "92988C",
            fontStyle: "italic",
          },
          { token: "key", foreground: light ? "165374" : "92CFE1" },
        ],
      });
      editor.setTheme(name);
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);
}
