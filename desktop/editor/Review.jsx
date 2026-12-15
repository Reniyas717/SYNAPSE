import React, { useLayoutEffect, useRef } from "react";
import { Check, GitCompareArrows, X } from "lucide-react";
import { editor, modelFor, options } from "./monaco";

export default function Review({ proposal, accept, reject, busy, dirty }) {
  const host = useRef(null);
  const { path, before, after } = proposal;
  useLayoutEffect(() => {
    const instance = editor.createDiffEditor(host.current, {
      ...options,
      readOnly: true,
      originalEditable: false,
      renderSideBySide: true,
      useInlineViewWhenSpaceIsLimited: true,
      renderSideBySideInlineBreakpoint: 720,
      ignoreTrimWhitespace: false,
      enableSplitViewResizing: true,
    });
    const original = modelFor(path, before, "baseline");
    const modified = modelFor(path, after, "proposed");
    instance.setModel({ original, modified });
    return () => {
      instance.dispose();
      original.dispose();
      modified.dispose();
    };
  }, [path, before, after]);
  return (
    <>
      <header className="se-row se-review">
        <GitCompareArrows size={15} />
        <span className="se-spacer" title={path}>
          {before === null ? "New file" : "Review"} · {path}
        </span>
        <button disabled={busy} onClick={reject}>
          <X /> Reject
        </button>
        <button
          className="se-primary"
          onClick={accept}
          disabled={dirty || busy}
        >
          <Check /> {busy ? "Saving…" : "Apply"}
        </button>
      </header>
      {dirty && (
        <div className="se-error">
          This file has unsaved edits. Reject the proposal and save your work
          before retrying.
        </div>
      )}
      <div ref={host} className="se-canvas" />
    </>
  );
}
