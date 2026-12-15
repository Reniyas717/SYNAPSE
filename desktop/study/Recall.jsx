import React, { useState } from "react";
import { CheckCircle2, Ghost } from "lucide-react";

function reviewKey(id, index) {
  return "synapse:review:" + id + ":" + index;
}

export default function Recall({ sessions, onGhost }) {
  const [version, refresh] = useState(0);
  const [notice, notify] = useState("");
  const [showAll, expand] = useState(false);
  const latest = new Map();
  for (const session of [...sessions].sort((a, b) => b.ended - a.ended)) {
    if (session.mode === "ghost") continue;
    session.concepts?.forEach((label, index) => {
      if (!label?.trim()) return;
      const name = label.trim().toLowerCase();
      if (latest.has(name)) return;
      const key = reviewKey(session.id, index);
      let checked = false;
      try {
        checked = localStorage.getItem(key) === "yes";
      } catch {}
      latest.set(name, { key, label, checked });
    });
  }
  const topics = [...latest.values()].sort(
    (a, b) => Number(a.checked) - Number(b.checked),
  );
  const due = topics.filter((t) => !t.checked);
  function mark({ key, checked }) {
    try {
      if (checked) localStorage.removeItem(key);
      else localStorage.setItem(key, "yes");
      refresh(version + 1);
      notify("");
    } catch {
      notify("Allow local storage to save your self-check.");
    }
  }
  return (
    <section>
      <h3>
        Knowledge debt <span>{due.length} to review</span>
      </h3>
      <p>
        {topics.length
          ? "In Ghost mode, recreate one example unaided. Explain why it works and test an edge case. Mark your own review below. A later session can reopen a topic."
          : "Topics from agent responses will appear here. Start a Ghost session to practise without agents."}
      </p>
      {topics.length === 0 && (
        <button onClick={() => onGhost()}>
          <Ghost size={15} />
          Start Ghost mode
        </button>
      )}
      {(showAll ? topics : topics.slice(0, 5)).map((topic) => (
        <div key={topic.key} className="studyRow studyTopic">
          <strong>{topic.label}</strong>
          <button onClick={() => onGhost(topic.label)}>
            <Ghost size={15} />
            Practise
          </button>
          <button aria-pressed={topic.checked} onClick={() => mark(topic)}>
            <CheckCircle2 size={15} />
            {topic.checked ? "Reviewed" : "Mark reviewed"}
          </button>
        </div>
      ))}
      {topics.length > 5 && (
        <button onClick={() => expand(!showAll)}>
          {showAll ? "Show fewer" : "Show all " + topics.length}
        </button>
      )}
      <div role="status">{notice}</div>
    </section>
  );
}
