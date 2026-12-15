"use client";

import { useEffect, useRef, useState } from "react";
import type { WebContainer } from "@webcontainer/api";
import "@xterm/xterm/css/xterm.css";
import type { Files } from "./files";

let queue = Promise.resolve();

async function writeFiles(vm: WebContainer, files: Files) {
  for (const [path, text] of Object.entries(files)) {
    if (path.includes("/"))
      await vm.fs.mkdir(path.slice(0, path.lastIndexOf("/")), {
        recursive: true,
      });
    await vm.fs.writeFile(path, text);
  }
}

export default function Shell({ files }: { files: Files }) {
  const host = useRef<HTMLDivElement>(null);
  const current = useRef(files);
  const vm = useRef<WebContainer | null>(null);
  const [error, setError] = useState("");
  const [url, setUrl] = useState("");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    current.current = files;
    const timeout = setTimeout(() => {
      if (vm.current)
        void writeFiles(vm.current, files).catch((err) =>
          setError(String(err)),
        );
    }, 350);
    return () => clearTimeout(timeout);
  }, [files]);
  useEffect(() => {
    let disposed = false;
    let release: () => void;
    const life = new Promise<void>((resolve) => {
      release = resolve;
    });
    queue = queue
      .then(async () => {
        if (!host.current || disposed) return;
        if (!window.crossOriginIsolated) {
          setError(
            "This terminal needs cross-origin isolation. Open Synapse directly in desktop Chrome.",
          );
          return;
        }
        const [{ WebContainer }, { Terminal }, { FitAddon }] =
          await Promise.all([
            import("@webcontainer/api"),
            import("@xterm/xterm"),
            import("@xterm/addon-fit"),
          ]);
        if (disposed || !host.current) return;
        const term = new Terminal({
          fontSize: 13,
          cursorBlink: true,
          theme: { background: "#141414", foreground: "#eeeeea" },
        });
        const fit = new FitAddon();
        term.loadAddon(fit);
        term.open(host.current);
        const observe = new ResizeObserver(() => {
          if (host.current?.clientWidth) fit.fit();
        });
        observe.observe(host.current);
        try {
          const instance = await WebContainer.boot({ coep: "credentialless" });
          vm.current = instance;
          if (disposed) return;
          await writeFiles(instance, current.current);
          instance.on("server-ready", (_, address) => setUrl(address));
          const shell = await instance.spawn("jsh", {
            terminal: { cols: term.cols, rows: term.rows },
          });
          const writer = shell.input.getWriter();
          void shell.output
            .pipeTo(
              new WritableStream({
                write(data) {
                  term.write(data);
                },
              }),
            )
            .catch(() => {});
          term.onData((data) => {
            void writer.write(data).catch(() => {});
          });
          term.onResize((size) => shell.resize(size));
          setReady(true);
          term.focus();
          await life;
          shell.kill();
        } finally {
          observe.disconnect();
          term.dispose();
          vm.current?.teardown();
          vm.current = null;
        }
      })
      .catch((err) => {
        if (!disposed) setError("WebContainer failed to start. " + String(err));
      });
    return () => {
      disposed = true;
      release();
    };
  }, []);
  return (
    <>
      {error ||
        (!ready
          ? "Starting browser shell…"
          : "Node.js · editor changes sync to shell · shell-only files are temporary")}
      {url && (
        <a href={url} target="_blank" rel="noreferrer">
          {" "}
          · Open preview ↗
        </a>
      )}
      <div
        ref={host}
        style={{ height: 180, marginTop: 6, background: "#141414" }}
      />
    </>
  );
}
