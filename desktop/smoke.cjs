const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
module.exports = async ({ win, app, dialog }) => {
  const dir = fs.mkdtempSync(path.join(app.getPath("temp"), "synapse-demo-"));
  const file = path.join(dir, "search.js"),
    input =
      "export function search(values, target) {  \n  return values.indexOf(target);\n}\n";
  fs.writeFileSync(file, input);
  for (const name of [
    "index.html",
    "styles.css",
    "App.tsx",
    "readme.md",
    "package.json",
    "report.pdf",
    "slides.pptx",
    ".gitignore",
    "main.py",
    "vite.config.ts",
  ])
    fs.writeFileSync(path.join(dir, name), name === "package.json" ? "{}" : "");
  fs.mkdirSync(path.join(dir, "src"));
  const git = (...args) =>
    require("node:child_process").execFileSync(
      "git",
      [
        "-c",
        "user.name=Test",
        "-c",
        "user.email=test@example.invalid",
        "-c",
        "commit.gpgSign=false",
        ...args,
      ],
      { cwd: dir, windowsHide: true },
    );
  git("init", "-q", "-b", "main");
  git("add", ".");
  git("commit", "-qm", "Add search helper");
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
    await win.webContents.capturePage();
    await pause(650);
    fs.writeFileSync(
      path.join(__dirname, "dist", name + ".png"),
      (await win.webContents.capturePage()).toPNG(),
    );
  };
  await click(".welcome .primary");
  await click('.tree button[title="search.js"]');
  await wait('!!document.querySelector(".monaco-editor")');
  const bg =
    'getComputedStyle(document.querySelector(".monaco-editor-background")).backgroundColor';
  await click('[aria-label="Theme"]');
  await pause(350);
  console.log("editor light", await js(bg));
  await shot("dock-light");
  await click(".roleTrigger");
  await wait('!!document.querySelector(".roleMenu:popover-open")');
  assert.equal(
    await js('document.querySelectorAll(".roleMenu button").length'),
    8,
  );
  await shot("role-menu");
  await wait('document.activeElement.dataset.role==="builder"');
  await js(
    'document.activeElement.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowDown",bubbles:true}))',
  );
  await wait('document.activeElement.dataset.role==="architect"');
  await js("document.activeElement.click()");

  await wait(
    'document.querySelector(".roleTrigger").textContent==="Architect"',
  );
  await click(".roleTrigger");
  await click('[data-role="builder"]');
  await wait('document.querySelector(".roleTrigger").textContent==="Builder"');
  console.log("PASS role picker and role switching");
  assert.ok(
    await js(
      'Array.from(document.querySelectorAll(".fileGlyph")).every(img=>img.naturalWidth>0)',
    ),
  );
  assert.ok(
    await js(
      'document.querySelector(".se-tabs img").src.endsWith("/javascript.svg")',
    ),
  );
  await click('[aria-label="Git"]');
  await wait(
    'document.querySelector(".activityTitle strong")?.textContent==="1 commit"',
  );
  await shot("git-panel");
  await click(".activityTitle button");
  await wait(
    'document.querySelectorAll(".year .activityDays button").length===365 && document.querySelector(".dayLog")?.textContent.includes("Add search helper")',
  );
  await shot("git-year");
  assert.ok(
    await js(
      'Array.from(document.querySelectorAll(".year .activityMonths span")).every(s=>s.offsetHeight<22 && s.scrollWidth<=s.clientWidth)',
    ),
  );
  await click('.year button[data-level="0"]');
  await wait(
    'document.querySelector(".year").textContent.includes("No commits on this date.")',
  );
  await click('.year button:not([data-level="0"])');
  await wait('!!document.querySelector(".dayLog button")');
  await click(".dayLog button");
  await wait('!!document.querySelector(".sheet.diff")');
  await click(".sheet .close");
  git("switch", "-qc", "feature/search");
  fs.writeFileSync(
    path.join(dir, "filter.js"),
    "export const active = true;\n",
  );
  git("add", "filter.js");
  git("commit", "-qm", "Filter search results by project");
  git("tag", "v1.0");
  git("switch", "-q", "main");
  git("commit", "-qm", "Document the search API", "--allow-empty");
  git(
    "merge",
    "-q",
    "--no-ff",
    "feature/search",
    "-m",
    "Merge project filters",
  );
  await click('.side [title="Refresh"]');
  await wait('document.querySelectorAll(".graphPanel .commitRow").length===4');
  assert.equal(
    await js('document.querySelectorAll(".tree .activityGrid").length'),
    1,
  );
  await shot("branches");
  await click(".graphPanel .commitRow");
  await wait(
    'document.querySelectorAll(".historyGraph .commitRow").length===4',
  );
  await js(
    `Array.from(document.querySelectorAll(".historyGraph .commitRow")).find(b=>b.textContent.includes("Filter search")).click()`,
  );
  await wait(
    'document.querySelector(".patchPreview .added")?.parentElement.textContent.includes("active = true")',
  );
  await shot("history");
  assert.ok(
    await js(
      'document.querySelector(".patchPreview").scrollWidth<=document.querySelector(".patchPreview").clientWidth',
    ),
  );

  await js(
    `const search=document.querySelector(".graphSearch input");Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(search,"document");search.dispatchEvent(new Event("input",{bubbles:true}));true`,
  );
  await wait(
    'document.querySelector(".commitInfo h3")?.textContent==="Document the search API"',
  );
  await click(".historyGraph .close");
  git("branch", "extra");
  git("switch", "-q", "extra");
  git("commit", "-qm", "Only on extra", "--allow-empty");
  git("switch", "-q", "main");
  await click('.side [title="Refresh"]');
  await wait('document.querySelectorAll(".graphPanel .commitRow").length===5');
  await js(
    `const scope=document.querySelector(".graphHead select");scope.value="current";scope.dispatchEvent(new Event("change",{bubbles:true}));true`,
  );
  await wait('document.querySelectorAll(".graphPanel .commitRow").length===4');
  assert.ok(
    await js(
      '!document.querySelector(".graphPanel").textContent.includes("Only on extra")',
    ),
  );
  await click('[aria-label="Files"]');
  console.log("PASS merge graph, commit selection and patch preview");
  console.log("PASS file icons and Git calendar through commit diff");
  assert.equal(await js(bg), "rgb(255, 255, 255)");
  await click('[aria-label="Word wrap"]');
  await wait('localStorage.wordWrap==="off"');
  await click('[aria-label="Word wrap"]');
  await wait('localStorage.wordWrap==="on"');
  const panelWidth = () => js('document.querySelector(".agents").offsetWidth');
  const initial = await panelWidth();
  const resizeKey = (key) =>
    js(
      `document.querySelector(".dockGrip").dispatchEvent(new KeyboardEvent("keydown",{key:"${key}",bubbles:true}))`,
    );
  const { x, y } = await js(
    '(()=>{const rect=document.querySelector(".dockGrip").getBoundingClientRect();return {x:Math.round(rect.left+4),y:Math.round(rect.top+90)}})()',
  );
  console.log(
    "hit",
    x,
    y,
    await js(`document.elementFromPoint(${x},${y})?.className`),
  );
  win.webContents.debugger.attach();
  try {
    for (const [type, left, buttons] of [
      ["mouseMoved", x, 0],
      ["mousePressed", x, 1],
      ["mouseMoved", x - 80, 1],
      ["mouseReleased", x - 80, 0],
    ]) {
      await win.webContents.debugger.sendCommand("Input.dispatchMouseEvent", {
        type,
        x: left,
        y,
        button: "left",
        buttons,
        clickCount: 1,
      });
      await pause(100);
    }
  } finally {
    win.webContents.debugger.detach();
  }
  console.log("drag", initial, await panelWidth());
  assert.ok(Math.abs((await panelWidth()) - initial - 80) <= 2);
  await resizeKey("Enter");
  await pause(100);
  await resizeKey("ArrowLeft");
  await pause(120);
  assert.equal(await panelWidth(), initial + 16);
  await click('[aria-label="Agents"]');
  await click('[aria-label="Agents"]');
  assert.equal(await panelWidth(), initial + 16);
  await resizeKey("Enter");
  win.setSize(1000, 640);
  await pause(500);
  await resizeKey("End");
  await pause(250);
  await shot("dock-small");
  await click('[aria-label="Agent Arena"]');
  await wait('!!document.querySelector(".arena .modelButton")');
  await click(".arena .modelButton");
  await wait('!!document.querySelector(".modelShade[open]")');
  await js(
    'document.querySelector(".modelSearch input").dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))',
  );
  await wait(
    '!document.querySelector(".modelShade") && !!document.querySelector(".overlay[open]")',
  );
  await click(".sheet .close");
  console.log(
    "layout",
    await js(
      'JSON.stringify([innerWidth,...[".app",".work",".middle",".agents",".modelButton"].map(s=>{const b=document.querySelector(s).getBoundingClientRect();return [b.x,b.width,b.right]})])',
    ),
  );
  assert.ok(
    await js(
      'document.querySelector(".agents").getBoundingClientRect().right<=innerWidth+1',
    ),
  );
  assert.ok(
    await js(
      'document.querySelector(".middle").clientWidth>=295 && document.querySelector(".modelButton").getBoundingClientRect().bottom<innerHeight',
    ),
  );
  await click('[aria-label="Settings"]');
  await shot("settings-small");
  await click(".sheet .expandSheet");
  await pause(120);
  assert.ok(
    await js('document.querySelector(".sheet").clientWidth>innerWidth-60'),
  );
  await click(".sheet .expandSheet");
  await click("form.settings .outline");
  await click(".modelSheet .expandSheet");
  await pause(150);
  assert.ok(
    await js('document.querySelector(".modelSheet").clientWidth>innerWidth-60'),
  );
  await click('[title="Close models"]');
  await resizeKey("Enter");
  win.setSize(1480, 940);
  await click('[aria-label="Theme"]');
  await pause(350);
  assert.equal(await js(bg), "rgb(17, 18, 17)");
  console.log("PASS editor themes, dock sizing and dialog expansion");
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
    'document.querySelectorAll(".providerToggle").length===6 && !document.querySelector(".modelSheet").textContent.includes("Checking")',
  );
  assert.equal(await js('document.querySelectorAll(".modelLine").length'), 0);
  await shot("providers");
  const searchModels = (term) =>
    js(
      `(()=>{const input=document.querySelector(".modelSearch input");Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(input,${JSON.stringify(term)});input.dispatchEvent(new Event("input",{bubbles:true}));return true})()`,
    );
  await searchModels("offline");
  await wait(
    'document.querySelectorAll(".modelLine").length===1 && !!document.querySelector("[data-model-provider=local]")',
  );
  await searchModels("");
  await wait(
    'document.querySelectorAll(".providerToggle").length===6 && !document.querySelector(".modelLine")',
  );
  await click('[data-provider="gemini"]');
  await wait('!!document.querySelector("[data-model-provider=gemini]")');
  await click('[data-provider="codex"]:enabled');
  await wait('!!document.querySelector("[data-model-provider=codex]")');
  assert.equal(
    await js(
      'document.querySelectorAll(".providerToggle[aria-expanded=true]").length',
    ),
    1,
  );
  assert.ok(
    await js(
      'Array.from(document.querySelectorAll("[data-model-provider]")).every(b=>b.dataset.modelProvider==="codex")',
    ),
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
    await click('[data-provider="codex"]:enabled');
    await wait(
      `document.querySelector('${selector}')?.getAttribute("aria-pressed")==="true"`,
    );
  }
  const providers = await js(
    'Array.from(document.querySelectorAll("[data-provider]"),b=>b.dataset.provider)',
  );
  for (const id of ["codex", "gemini", "claude", "groq", "ollama", "local"])
    assert.ok(providers.includes(id), id);
  await click('.modelLine button[title="Favorite model"]');
  await click('[title="Favorites only"]');
  await wait('document.querySelectorAll(".modelLine").length===1');
  await click('[title="Favorites only"]');
  await click('[data-provider="local"]:enabled');
  await click('[data-model-provider="local"]');
  await click('[title="New thread"]');
  await click(".modelButton");
  await click('[data-provider="local"]:enabled');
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
