const esbuild = require("esbuild"),
  fs = require("node:fs");
process.chdir(__dirname);
esbuild.buildSync({
  absWorkingDir: __dirname,
  entryPoints: {
    studio: "studio.jsx",
    worker: "../node_modules/monaco-editor/esm/vs/editor/editor.worker.js",
  },
  outdir: "dist",
  bundle: true,
  minify: true,
  jsx: "automatic",
  loader: { ".woff2": "file", ".ttf": "file" },
  define: { "process.env.NODE_ENV": '"production"' },
});
fs.copyFileSync("index.html", "dist/index.html");
