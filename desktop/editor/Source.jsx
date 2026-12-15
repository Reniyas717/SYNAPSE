import React, { useLayoutEffect, useRef, useState } from "react";
import { editor, options } from "./monaco";

export default function Source({ doc, line, changed, wrap }) {
  const host = useRef(null),
    instance = useRef(null),
    cb = useRef(changed);
  const [cursor, set] = useState({ lineNumber: 1, column: 1 });
  cb.current = changed;
  useLayoutEffect(() => {
    const view = (instance.current = editor.create(host.current, {
      ...options,
      model: doc.model,
      ariaLabel: "Source editor for " + doc.path,
    }));
    if (doc.view) view.restoreViewState(doc.view);
    const move = view.onDidChangeCursorPosition((e) => set(e.position));
    const update = view.onDidChangeModelContent(() => cb.current(doc));
    set(view.getPosition());
    view.focus();
    return () => {
      doc.view = view.saveViewState();
      move.dispose();
      update.dispose();
      view.dispose();
    };
  }, [doc]);
  useLayoutEffect(() => {
    instance.current.updateOptions({ wordWrap: wrap ? "on" : "off" });
  }, [doc, wrap]);
  useLayoutEffect(() => {
    if (!line?.number) return;
    const view = instance.current;
    view.setPosition({ lineNumber: line.number, column: 1 });
    view.revealLineInCenter(line.number);
    view.focus();
  }, [line]);
  return (
    <>
      <div className="se-canvas" ref={host} />
      <div className="se-meta">
        <span className="se-spacer" title={doc.path}>
          {doc.path}
        </span>
        <span>
          Ln {cursor.lineNumber}, Col {cursor.column}
        </span>
        <span>{doc.model.getLanguageId()}</span>
      </div>
    </>
  );
}
