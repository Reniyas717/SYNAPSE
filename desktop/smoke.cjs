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
    for (let i = 0; i < 450; i++) {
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
  await click('[title="Provider settings"]');
  await click("form.settings .outline");
  await wait('!!document.querySelector(".modelSheet")');
  await click('[title="Close models"]');
  await click(".modelButton");
  await wait(
    'document.querySelectorAll(".modelGroup small").length>=6 && !document.querySelector(".modelSheet").textContent.includes("Checking")',
  );
  if (await js('!!document.querySelector(".usageBlock")')) {
    await wait(
      '!document.querySelector(".modelSheet").textContent.includes("Loading usage")',
    );
    console.log(
      "Usage windows",
      await js('document.querySelectorAll(".usageWindow progress").length'),
    );
  }
  await shot("models");
  const ids = await js(
    `Array.from(document.querySelectorAll('[data-model-provider="codex"][data-route="account"]'),b=>b.title)`,
  );
  console.log("Codex models", ids);
  if (ids.includes("gpt-6.3-astra")) {
    const selector = '[title="gpt-6.3-astra"]';
    const profile = await js(
      `document.querySelector('${selector}').parentElement.querySelector("select")?.value`,
    );
    const labels = require("./engine/profiles.cjs").profileNames();
    const usage = await js('document.querySelector(".modelSheet").textContent');
    const options = await js(
      `Array.from(document.querySelector('${selector}').parentElement.querySelectorAll("option"),o=>[o.value,o.text])`,
    );
    for (const [id, label] of options) {
      if (!id) continue;
      assert.equal(label, labels[id]);
      assert.ok(usage.includes(label));
      assert.ok(!usage.includes(id.slice(0, 8)));
    }
    console.log("Checked profile options", options.length);
    await click(selector);
    await wait(
      'document.querySelector(".modelButton").textContent.includes("GPT-6.3 Astra")',
    );
    if (profile)
      assert.ok(
        (
          await js('document.querySelector(".modelButton").textContent')
        ).includes(require("./engine/profiles.cjs").profileNames()[profile]),
      );
    await click(".modelButton");
    await wait(
      `document.querySelector('${selector}')?.getAttribute("aria-pressed")==="true"`,
    );
  }
  const providers = await js(
    'Array.from(document.querySelectorAll("[data-model-provider]"),b=>b.dataset.modelProvider)',
  );
  for (const id of ["codex", "gemini", "claude", "groq", "ollama", "local"])
    assert.ok(providers.includes(id), id);
  await click('.modelLine button[title="Favorite model"]');
  await click('[title="Favorites only"]');
  await wait('document.querySelectorAll(".modelLine").length===1');
  await click('[title="Favorites only"]');
  await click('[data-model-provider="local"]');
  await click('[title="New thread"]');
  await click(".modelButton");
  await click('[data-model-provider="local"]');
  console.log("PASS grouped provider choices, favorites and switching");
  await click(".agentSwitcher button:last-child");
  const available = await js("window.studio.cliList()");
  for (const [name, installed] of Object.entries(available)) {
    if (!installed) continue;
    await click('input[value="' + name + '"]');
    await click(".cliStart .primary");
    await wait(
      'document.querySelector(".cliConsole:not([hidden]) .xterm-rows")?.textContent.includes("Session ended")',
    );
    const result = await js(
      'document.querySelector(".cliConsole:not([hidden]) .xterm-rows").textContent',
    );
    assert.match(result, /\d+\.\d+\.\d+/);
    console.log("PASS native " + name + " version through Electron PTY");
    await click('[title="New native session"]');
  }
  await click(".agentSwitcher button:first-child");
  await click('[aria-label="Study history"]');
  await wait('!!document.querySelector(".studioStudy")');
  console.log(
    "PASS real desktop editor, diff, file write, checkpoint restore, PTY, study view",
  );
  await js(
    `Array.from(document.querySelectorAll("button")).find(b=>b.textContent.includes("Start Ghost mode")).click()`,
  );
  await wait(
    'document.body.innerText.includes("End solo practice") && !document.querySelector(".composer")?.offsetWidth',
  );
  await js(
    `Array.from(document.querySelectorAll("button")).find(b=>b.textContent.includes("End solo practice")).click()`,
  );
  await wait(
    'Array.from(document.querySelectorAll(".studioStudy tr")).some(r=>r.cells[0].textContent==="ghost" && r.cells[1].textContent==="1")',
  );
  console.log("PASS Ghost hides composer and records solo session");
  app.exit(0);
};
