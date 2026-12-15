import { useEffect, useId, useRef, useState } from "react";
import {
  Hammer,
  Blocks,
  Bug,
  ScanEye,
  FlaskConical,
  GraduationCap,
  ClipboardCheck,
  BookOpen,
  Check,
  ChevronDown,
} from "lucide-react";
const roles = {
  builder: [Hammer, "Builder", "Implement a feature or change files"],
  architect: [Blocks, "Architect", "Plan modules and compare approaches"],
  debugger: [Bug, "Debugger", "Trace an error and propose a fix"],
  reviewer: [ScanEye, "Reviewer", "Find defects and missing edge cases"],
  tester: [FlaskConical, "Tester", "Write tests and reproduce failures"],
  mentor: [GraduationCap, "Mentor", "Learn a concept with guided examples"],
  examiner: [ClipboardCheck, "Examiner", "Practise a project viva"],
  researcher: [BookOpen, "Researcher", "Check assumptions against your code"],
};
export default function RolePicker({ value, disabled, choose }) {
  const [Icon, name] = roles[value] || roles.builder;
  const menu = useRef(null),
    trigger = useRef(null);
  const [open, toggle] = useState(false);
  const id = useId();
  function place() {
    const box = trigger.current.getBoundingClientRect();
    const el = menu.current;
    const above = box.top > innerHeight - box.bottom;
    el.style.left = Math.max(8, Math.min(box.left, innerWidth - 320)) + "px";
    el.style.maxHeight =
      (above ? box.top : innerHeight - box.bottom) - 16 + "px";
    el.style.bottom = above ? innerHeight - box.top + 6 + "px" : "auto";
    el.style.top = above ? "auto" : box.bottom + 6 + "px";
  }
  useEffect(() => {
    if (!open) return;
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open]);
  function keys(e) {
    const buttons = Array.from(menu.current.querySelectorAll("button"));
    const index = buttons.indexOf(document.activeElement);
    const next = {
      ArrowUp: index - 1,
      ArrowDown: index + 1,
      Home: 0,
      End: buttons.length - 1,
    };
    if (Object.hasOwn(next, e.key)) {
      e.preventDefault();
      buttons[(next[e.key] + buttons.length) % buttons.length].focus();
    }
    if (e.key === "Tab") menu.current.hidePopover();
  }
  return (
    <>
      <button
        type="button"
        ref={trigger}
        disabled={disabled}
        popoverTarget={id}
        aria-label={"Agent role, " + name}
        aria-haspopup="menu"
        aria-expanded={open}
        className="roleTrigger"
        onKeyDown={(e) => {
          if (["ArrowUp", "ArrowDown"].includes(e.key)) {
            e.preventDefault();
            menu.current.showPopover();
          }
        }}
      >
        <Icon />
        {name}
        <ChevronDown />
      </button>
      <div
        popover="auto"
        id={id}
        ref={menu}
        className="roleMenu"
        role="menu"
        aria-label="Agent role"
        onBeforeToggle={(e) => {
          if (e.newState === "open") place();
        }}
        onToggle={(e) => {
          const visible = e.newState === "open";
          toggle(visible);
          if (visible)
            menu.current
              .querySelector("[aria-checked=true]")
              ?.focus({ preventScroll: false });
        }}
        onKeyDown={keys}
      >
        {Object.entries(roles).map(([key, [Glyph, title, description]]) => (
          <button
            key={key}
            type="button"
            role="menuitemradio"
            aria-checked={value === key}
            tabIndex={-1}
            data-role={key}
            onClick={() => {
              choose(key);
              menu.current.hidePopover();
              trigger.current.focus();
            }}
          >
            <Glyph />
            <span>
              <strong>{title}</strong>
              <small>{description}</small>
            </span>
            {value === key && <Check />}
          </button>
        ))}
      </div>
    </>
  );
}
