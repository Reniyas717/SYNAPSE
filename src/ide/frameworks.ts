import type { Files } from "./files";

export type Template = "React" | "Vue" | "Express";
export const templates: Template[] = ["React", "Vue", "Express"];

export function scaffold(name: Template): Files {
  const server = name === "Express";
  const react = name === "React";
  const deps = server
    ? { express: "^5.1.0" }
    : react
      ? { react: "^19.0.0", "react-dom": "^19.0.0", vite: "^6.4.0" }
      : { vue: "^3.5.0", vite: "^6.4.0" };
  const manifest = JSON.stringify(
    {
      name: "synapse-lab",
      private: true,
      type: "module",
      scripts: { dev: server ? "node server.js" : "vite --host 0.0.0.0" },
      dependencies: deps,
    },
    null,
    2,
  );
  if (server)
    return {
      "server.js": `import express from "express";

const app = express();
app.get("/", (req, res) => res.json({ message: "Hello from Synapse" }));
app.listen(3000, () => console.log("Listening on port 3000"));
`,
      "package.json": manifest,
    };
  const entry = react ? "main.jsx" : "main.js";
  return {
    [entry]: react
      ? `import React from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

function App() {
  return <h1>Hello from React</h1>;
}

createRoot(document.querySelector("#app")).render(<App />);
`
      : `import { createApp, h } from "vue";
import "./style.css";

createApp({ render: () => h("h1", "Hello from Vue") }).mount("#app");
`,
    "style.css": "body { font: 16px system-ui; padding: 3rem; }\n",
    "index.html": `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Synapse lab</title></head>
<body>
  <div id="app"></div>
  <script type="module" src="/${entry}"></script>
</body>
</html>`,
    "package.json": manifest,
  };
}
