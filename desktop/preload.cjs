const { contextBridge, ipcRenderer } = require("electron");
const api = {};
for (const key of "models loginStart cliList cliStart cliStop cliWrite cliResize arenaStage arenaTest open recent list read write search git checkpoints snapshot settings configure cloud state persist run cancel terminalStart terminalStop terminalWrite terminalResize preview".split(
  " ",
)) {
  api[key] = (...args) => ipcRenderer.invoke("studio:" + key, ...args);
}
for (const key of ["Native", "Terminal", "Activity"]) {
  api["on" + key] = (fn) => {
    const receive = (_, value) => fn(value);
    ipcRenderer.on(key, receive);
    return () => ipcRenderer.removeListener(key, receive);
  };
}
contextBridge.exposeInMainWorld("studio", api);
