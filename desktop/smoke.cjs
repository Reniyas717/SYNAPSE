const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
module.exports = async ({ win, app, dialog }) => {
  const dir = fs.mkdtempSync(path.join(app.getPath("temp"), "synapse-demo-"));
  const file = path.join(dir, "search.js"),
    input =
      "export function search(values, target) {  \n  return values.indexOf(target);\n}\n";
  fs.writeFileSync(file, input);
  dialog.showOpenDialog = async () => ({ filePaths: [dir] });
  const js = (code) => win.webContents.executeJavaScript(code);
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  const wait = async (expr) => {
    for (let i = 0; i < 120; i++) {
      if (await js(expr)) return;
      await pause(150);
    }
    throw Error(
      "Missing " +
        expr +
        " " +
        (await js("document.body.innerText.slice(-1000)")),
    );
  };
  const click = async (sel) => {
    const el = "document.querySelector(" + JSON.stringify(sel) + ")";
    await wait(el + "!=null");
    await js(el + ".click()");
  };
  const shot = async (name) => {
    await pause(600);
    fs.writeFileSync(
      path.join(__dirname, "dist", name + ".png"),
      (await win.webContents.capturePage()).toPNG(),
    );
  };
  await click(".welcome .primary");
  await click('.tree button[title="search.js"]');
  await wait('!!document.querySelector(".monaco-editor")');
  await click('[title="Attach active file"]');
  await js(
    `const input=document.querySelector('.composer textarea');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,'remove trailing spaces');input.dispatchEvent(new Event('input',{bubbles:true}));true`,
  );
  await click('[title="Send"]');
  await click(".talk .outline");
  await wait('!!document.querySelector(".monaco-diff-editor")');
  await shot("review");
  await click(".se-review .se-primary");
  await wait('!document.querySelector(".se-review")');
  assert.equal(fs.readFileSync(file, "utf8"), input.replace("  \n", "\n"));
  await click('[aria-label="History"]');
  await click(".tree .result");
  await click(".se-review .se-primary");
  await wait('!document.querySelector(".se-review")');
  assert.equal(fs.readFileSync(file, "utf8"), input);
  await click('[aria-label="Files"]');
  await click('[aria-label="Terminal"]');
  await wait('!!document.querySelector(".xterm")');
  const output = await js(`new Promise(async resolve=>{
 let log='';const off=window.studio.onTerminal(data=>{log+=data;if(log.includes('SYNAPSE_42')){off();resolve('ok')}})
 setTimeout(()=>resolve(log.slice(-500)),18000)
 await window.studio.terminalWrite('echo SYNAPSE_$(6*7)\\r')
 })`);
  assert.equal(output, "ok");
  await wait(
    'document.querySelector(".xterm-rows")?.textContent.includes("SYNAPSE_42")',
  );
  await shot("workspace");
  await js(`window.studio.terminalWrite('exit\\r')`);
  await wait(
    'document.querySelector(".xterm-rows")?.textContent.includes("Shell closed")',
  );
  await click('[aria-label="Study history"]');
  await wait('!!document.querySelector(".studioStudy")');
  console.log(
    "PASS real desktop editor, diff, file write, checkpoint restore, PTY, study view",
  );
  app.exit(0);
};
