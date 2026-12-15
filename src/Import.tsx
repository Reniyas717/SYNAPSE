import { useState } from "react";
export type Source = { name: string; content: string };
export function Import({ open }: { open: (file: Source) => void }) {
  const [msg, status] = useState("");
  return (
    <form
      className="race"
      onSubmit={async (e) => {
        e.preventDefault();
        const path = String(new FormData(e.currentTarget).get("url"))
          .trim()
          .match(
            /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/blob\/([\w./-]+)$/,
          );
        if (!path || path[2].includes(".."))
          return status("Use a public github.com file URL containing /blob/.");
        try {
          status("Loading…");
          const response = await fetch(
            "https://raw.githubusercontent.com/" + path[1] + "/" + path[2],
          );
          if (!response.ok) throw Error();
          const content = await response.text();
          if (content.length > 80000 || content.includes("\0"))
            return status("Choose a text file under 80k characters.");
          open({ name: path[2].split("/").pop()!, content });
        } catch {
          status("Could not read this file. Check its visibility and URL.");
        }
      }}
    >
      <input
        name="url"
        aria-label="GitHub file URL"
        placeholder="https://github.com/…/blob/main/app.js"
        required
      />
      <button>Import file</button>
      <span role="status">{msg}</span>
    </form>
  );
}
