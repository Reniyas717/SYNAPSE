For my friend Kupo Lopes.

<a name="top"></a>
<div align="center">

<img src="src/app/icon.svg" width="76" height="76" alt="">

# SYNAPSE

**An AI coding studio and practice lab for students**

Build with an agent. Review the diff. Solve the next problem on your own.

<a href="#start"><img src="docs/badges/electron.svg" alt="Electron 45"></a>
<a href="#start"><img src="docs/badges/next.svg" alt="Next.js 16"></a>
<a href="#start"><img src="docs/badges/nodejs.svg" alt="Node.js 22.12 or newer"></a>

[Quick start](#start) · [Features](#features) · [Try all four modes](#exercise) · [Agent roles](#agents) · [Development](#verification) · [Research](#research)

</div>

![Studio showing the original JavaScript file, a proposed edit and the Builder conversation](docs/screens/studio-review.png)

<p align="center">
  <em>Studio previews a whitespace cleanup from the offline tools. You can accept or reject the edit.</em><br>
  <a href="docs/screens/editor.png">View the web editor</a> &nbsp;·&nbsp;
  <a href="docs/screens/progress.png">View the progress dashboard</a>
</p>

<a name="start"></a>

## <img src="docs/icons/start.svg" width="23" alt=""> Quick start

Install **Git** and **Node.js 22.12 or newer** with npm. The first install downloads Electron.

```sh
git clone https://github.com/Reniyas717/SYNAPSE.git
cd SYNAPSE
npm ci
```

| Workspace | Run from the repository root | First step |
| --- | --- | --- |
| <img src="docs/icons/studio.svg" width="18" alt=""> **[Studio for Windows](docs/studio.md)** | `npm run studio` | Choose **Open project** and select [examples/grading](examples/grading). |
| <img src="docs/icons/lab.svg" width="18" alt=""> **[Web lab](docs/setup.md)** | `npm run dev` | Open [localhost:3000](http://localhost:3000) and choose **Explore demo**. |

**Try the web lab without an account.** Open **Binary search**, run the tests and start **Viva**. Explain why the search interval shrinks on each step. Finish the session and open **Replay** to see how your solution changed. The demo uses sample history and ungraded questions.

<a name="features"></a>

## <img src="docs/icons/features.svg" width="23" alt=""> What you can do

### Studio &nbsp; / &nbsp; Desktop IDE

- **Edit a real project.** Open a trusted folder, search files, run commands in the native terminal and preview a local development server.
- **Review proposed edits.** Attach a file, inspect the diff and decide what to apply. Restore an earlier saved version from history if a change breaks a test.
- **Trace a change through Git.** Use the commit calendar to spot active days and the branch graph to follow a merge. Search the history for a specific commit.
- **Compare two solutions.** Give two agents the same task in **Agent Arena**. Each works in a separate Git worktree so you can inspect their changes independently.

### Web lab &nbsp; / &nbsp; Guided practice

- **Practise with feedback.** Run a challenge, ask for a hint and explain the solution in a three-question viva. Graded feedback requires [cloud setup](#settings).
- **Revisit a decision.** Replay your edits to find where a failing test started passing. Use **Progress** to review past attempts or import a Studio summary.
- **Race a classmate.** With Supabase configured, create a private duel and join from a second account to try the same challenge.

<a name="exercise"></a>

## <img src="docs/icons/exercise.svg" width="23" alt=""> One bug, four ways to practise

A student needs **40 or more** to pass. The grading function handles 39 and 41 correctly. What happens at exactly 40?

Open [examples/grading](examples/grading) as your project in Studio, then open [grade.cjs](examples/grading/grade.cjs). Run the following command in Studio’s terminal.

```sh
node --test grade.test.cjs
```

Two tests pass. The test for 40 fails on purpose. Change the comparison, save the file and run the tests again. All three should pass.

| Mode | Skill to practise | Try it on the grading bug |
| --- | --- | --- |
| **Ghost** | Independent debugging | Choose **Study history → Start Ghost mode** and fix the bug without hints. |
| **Learn** | Tracing a condition | Predict the result at 40, then ask for a hint. Studio withholds patches and commands. |
| **Research** | Test design | Explain why the three test cases cover the boundary. Ask for an independent check. |
| **Build** | Code review | Attach the original file to a Builder thread and inspect the proposed diff. Which inputs change their result? |

For a blind attempt, start with Ghost. The [exercise guide](examples/grading/README.md) explains how to reset the example between modes.

<a name="agents"></a>

## <img src="docs/icons/agents.svg" width="23" alt=""> Agent roles and models

Choose a role beside the paperclip. Open **Choose model** to expand a provider, select an account or star a model. Each thread can use a different model.

| Role | What to ask for | Role | What to ask for |
| --- | --- | --- | --- |
| <img src="docs/icons/architect.svg" width="18" alt=""> **Architect** | Plan a change across files. | <img src="docs/icons/builder.svg" width="18" alt=""> **Builder** | Propose an implementation. |
| <img src="docs/icons/debugger.svg" width="18" alt=""> **Debugger** | Trace a failure to its cause. | <img src="docs/icons/tester.svg" width="18" alt=""> **Tester** | Write a test that reproduces it. |
| <img src="docs/icons/reviewer.svg" width="18" alt=""> **Reviewer** | Find defects and missed cases. | <img src="docs/icons/researcher.svg" width="18" alt=""> **Researcher** | Check assumptions against the attached code. |
| <img src="docs/icons/mentor.svg" width="18" alt=""> **Mentor** | Explain an unfamiliar concept. | <img src="docs/icons/examiner.svg" width="18" alt=""> **Examiner** | Run a viva on your implementation. |

<details>
<summary><strong>How accounts, attachments and offline tools work</strong></summary>

Studio can reuse existing Codex, Claude Code and Antigravity sign-ins. A detected account can appear before you sign in through Studio. Your provider determines which models you can run. The [Studio guide](docs/studio.md) also covers Gemini, Groq and local Ollama models.

The paperclip attaches the current contents of the active tab. Save other files before attaching them because Studio reads those from disk. To try the review flow without a model, choose offline tools and ask Builder to remove trailing spaces from a file that contains them.

</details>

<a name="stack"></a>

## <img src="docs/icons/stack.svg" width="23" alt=""> Technology stack

<div align="center">

**Desktop workspace**

<img src="docs/badges/electron.svg" alt="Electron 45">
<img src="docs/badges/monaco.svg" alt="Monaco Editor">
<img src="docs/badges/git.svg" alt="Git history">
<img src="docs/badges/sqlite.svg" alt="Local SQLite">

**Web application**

<img src="docs/badges/next.svg" alt="Next.js 16">
<img src="docs/badges/react.svg" alt="React 19">
<img src="docs/badges/typescript.svg" alt="TypeScript 5.9">

**Runtime and cloud services**

<img src="docs/badges/nodejs.svg" alt="Node.js 22.12 or newer">
<img src="docs/badges/supabase.svg" alt="Supabase cloud storage and authentication">
<img src="docs/badges/groq.svg" alt="Groq mentor">

</div>

Studio runs a native shell. The web lab uses a WebContainer terminal in the browser, Pyodide for Python and a remote Judge0 endpoint for C, C++ and Java after confirmation. See the [architecture diagrams](docs/architecture.md) for the execution paths.

<a name="settings"></a>

## <img src="docs/icons/settings.svg" width="23" alt=""> Optional cloud setup

Skip this section for the local demo. For saved accounts, duels and graded mentoring, follow the [installation guide](docs/setup.md).

1. Create a fresh Supabase project, enable email and password authentication and allow your local development URL.
2. Run the four SQL files in [supabase/migrations](supabase/migrations) in numerical order.
3. Copy [.env.example](.env.example) to `.env.local` at the repository root and fill in the values below.
4. Restart `npm run dev`, sign in and finish a challenge. Reload **Progress** to confirm the attempt was saved.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public client key. Never use a service-role key here. |
| `GROQ_API_KEY` | Server-only credential for hints and viva grading |

<a name="api"></a>

## <img src="docs/icons/api.svg" width="23" alt=""> Mentor API

`POST /api/mentor` accepts JSON and requires `Authorization: Bearer <Supabase user access token>`.

<details>
<summary><strong>Example hint request and response</strong></summary>

```json
{
  "kind": "hint",
  "mode": "adaptive",
  "task": "Return true for a score of 40 or higher.",
  "code": "function passes(score) { return score > 40 }",
  "history": [],
  "input": "Which case should I test next?"
}
```

An example response would be

```json
{
  "reply": "What does the comparison return when the score is exactly 40?",
  "score": null
}
```

Only the final viva answer receives a score. See the [request schema](src/mentor/protocol.ts) for limits and the [API guide](docs/api.md) for errors, session storage and duel operations.

</details>

<a name="structure"></a>

## <img src="docs/icons/structure.svg" width="23" alt=""> Project structure

```text
SYNAPSE/
├── desktop/
│   ├── main.cjs          Electron entry point
│   ├── editor/           Studio workspace and agent panel
│   ├── engine/           Agent providers and project tools
│   └── study/            Practice sessions
├── src/
│   ├── app/              Next.js pages and mentor API
│   ├── ide/              Browser editor and challenge runner
│   ├── mentor/           Hint and viva protocol
│   ├── insights/         Practice metrics
│   └── desktop/          Studio summary metrics
├── examples/grading/     Four-mode debugging exercise
├── supabase/migrations/  Database schema and access policies
└── docs/                 Guides, screenshots and seminar materials
```

<a name="verification"></a>

## <img src="docs/icons/verification.svg" width="23" alt=""> Development and testing

| Command | What it checks or produces |
| --- | --- |
| `npm test` | Browser IDE, mentor protocol and progress metrics |
| `npm run studio:test` | Desktop workspace, agent engine and provider accounts |
| `npm run check` | Generated Next.js types and TypeScript checks |
| `npm run studio:smoke` | Builds and launches Studio for a smoke test |
| `npm run build` then `npm start` | Builds and serves the production web app |
| `npm run studio:package` | Creates the portable Windows x64 build in `desktop/release` |

<a name="privacy"></a>

## <img src="docs/icons/privacy.svg" width="23" alt=""> Where your code goes

- **Studio** stores conversations and checkpoints in unencrypted local SQLite. Cloud agents receive the conversation and attached code. Keep secrets out of both.
- **Native CLI sessions** can edit files directly and continue running during Ghost mode. Stop them before solo practice.
- **Web lab** sends tutoring requests to Groq when configured. Remote compilation and speech recognition may send inputs to other providers. Replay frames contain code, and local drafts survive sign-out. Clear site data on shared machines.

<a name="research"></a>

## <img src="docs/icons/research.svg" width="23" alt=""> Research and seminar materials

SYNAPSE grew out of Chris Lopes’s seminar report *AI-Powered Programming: Achieving Efficiency Without Compromising Learning*. The [proposed study](docs/study.md) asks whether students who use staged hints can solve a new problem unaided seven days later. The demo data illustrates the workflow. No participant results are reported.

[Project report](docs/Synapse-Report.docx) · [Presentation](docs/Synapse.pptx) · [Research protocol](docs/Research-Protocol.docx) · [Architecture and diagrams](docs/architecture.md) · [Requirements](docs/requirements.md) · [API](docs/api.md)

---

<p align="center">
  <a href="#top">Back to top</a> &nbsp;·&nbsp;
  <a href="docs/studio.md">Studio guide</a> &nbsp;·&nbsp;
  <a href="docs/setup.md">Web lab guide</a> &nbsp;·&nbsp;
  <a href="docs/icons/LICENSE">Lucide icons</a> &nbsp;·&nbsp;
  <a href="docs/badges/LICENSE">Material Icon Theme</a>
</p>
