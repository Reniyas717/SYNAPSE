// An opaque-origin frame prevents access to the student's local storage and cookies.
// Work runs on a disposable worker so a tight loop cannot freeze the editor.
const bootstrap = String.raw`
self.onmessage = async function (event) {
  const { code, lang } = event.data;
  let output = "";
  const log = (...args) => {
    output += args.map(value => typeof value === "object" ? JSON.stringify(value) : String(value)).join(" ") + "\n";
    if (output.length > 32000) throw Error("Output exceeded 32 KB.");
  };
  console.log = console.warn = console.error = console.info = log;
  try {
    if (lang === "python") {
      const indexURL = "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";
      importScripts(indexURL + "pyodide.js");
      const runtime = await loadPyodide({indexURL, stdout: log, stderr: log});
      await runtime.runPythonAsync(code);
    } else {
      let script = code;
      if (lang === "typescript") {
        importScripts("https://cdn.jsdelivr.net/npm/typescript@5.8.3/lib/typescript.js");
        script = ts.transpile(code, {target:ts.ScriptTarget.ES2022, module:ts.ModuleKind.None});
      }
      const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
      await new AsyncFunction(script)();
    }
    postMessage({output});
  } catch (error) {
    postMessage({error: String(error)});
  }
};`;

export function localRun(
  code: string,
  lang: string,
  signal: AbortSignal,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const frame = document.createElement("iframe");
    frame.hidden = true;
    frame.sandbox.add("allow-scripts");
    frame.srcdoc = `<!doctype html>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob: https://cdn.jsdelivr.net; worker-src blob:; connect-src https://cdn.jsdelivr.net">
<script>
onmessage = ({data, source}) => {
  if (source !== parent) return;
  const worker = new Worker(URL.createObjectURL(new Blob([data.bootstrap], {type:"text/javascript"})));
  worker.onmessage = e => parent.postMessage(e.data, "*");
  worker.onerror = e => parent.postMessage({error: e.message || "Worker failed to load."}, "*");
  worker.postMessage({code:data.code,lang:data.lang});
};
</script>`;
    const finish = (error?: string, output?: string) => {
      clearTimeout(timeout);
      signal.removeEventListener("abort", stop);
      window.removeEventListener("message", receive);
      frame.remove();
      if (error) reject(new Error(error));
      else resolve(output || "");
    };
    const stop = () => finish("Stopped.");
    const receive = (event: MessageEvent) => {
      if (event.source !== frame.contentWindow) return;
      if (typeof event.data?.error === "string") finish(event.data.error);
      else if (typeof event.data?.output === "string")
        finish(undefined, event.data.output.slice(0, 32000));
    };
    const timeout = setTimeout(
      () => finish("Time limit reached. Check your loop or runtime download."),
      lang === "python" ? 60000 : lang === "typescript" ? 30000 : 5000,
    );
    signal.addEventListener("abort", stop);
    window.addEventListener("message", receive);
    frame.onload = () =>
      frame.contentWindow?.postMessage({ code, lang, bootstrap }, "*");
    document.body.append(frame);
  });
}
