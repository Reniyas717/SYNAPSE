import { useLayoutEffect, useRef, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";

export function AgentDock({ native, hidden, children }) {
  const [viewport, resize] = useState(window.innerWidth);
  const [widths, setWidths] = useState(() => ({
    chat: Number(localStorage.getItem("studio.width.chat")),
    cli: Number(localStorage.getItem("studio.width.cli")),
  }));
  const drag = useRef(null);
  useLayoutEffect(() => {
    const sync = () => resize(window.innerWidth);
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);
  const key = native ? "cli" : "chat";
  const min = Math.min(320, Math.floor(viewport * 0.42));
  const max = Math.max(
    min,
    Math.floor(
      viewport - 46 - Math.min(285, Math.max(185, viewport * 0.17)) - 300,
    ),
  );
  const clamp = (w) => Math.round(Math.min(max, Math.max(min, w)));
  const width = clamp(
    widths[key] ||
      Math.min(native ? 1060 : 540, viewport * (native ? 0.54 : 0.27)),
  );
  function change(w) {
    const next = w === null ? 0 : clamp(w);
    setWidths((prev) => ({ ...prev, [key]: next }));
    localStorage.setItem("studio.width." + key, String(next));
  }
  return (
    <div className="agents" hidden={hidden} style={{ width }}>
      <div
        role="separator"
        className="dockGrip"
        tabIndex={0}
        aria-label="Resize agent panel"
        aria-orientation="vertical"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={width}
        title="Drag to resize · Double-click to reset"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, width };
        }}
        onPointerMove={(e) => {
          if (drag.current && e.currentTarget.hasPointerCapture(e.pointerId))
            change(drag.current.width + drag.current.x - e.clientX);
        }}
        onLostPointerCapture={() => (drag.current = null)}
        onDoubleClick={() => change(null)}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 64 : 16;
          const keys = {
            ArrowLeft: width + step,
            ArrowRight: width - step,
            Home: min,
            End: max,
            Enter: null,
          };
          if (Object.hasOwn(keys, e.key)) {
            e.preventDefault();
            change(keys[e.key]);
          }
        }}
      />
      {children}
    </div>
  );
}

export function DialogLayer({ className, label, close, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const layer = ref.current;
    layer.showModal();
    layer
      .querySelector(".modelSearch input, .palette input, .preview input")
      ?.focus();
    return () => layer.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) close();
      }}
    >
      {children}
    </dialog>
  );
}

export function ExpandButton() {
  const [large, set] = useState(false);
  const Icon = large ? Minimize2 : Maximize2;
  return (
    <button
      type="button"
      className="expandSheet"
      aria-pressed={large}
      title={large ? "Restore dialog" : "Expand dialog"}
      onClick={() => set(!large)}
    >
      <Icon />
    </button>
  );
}
