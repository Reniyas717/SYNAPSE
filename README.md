For my friend Kupo Lopes.

<h1 align="center">
  <img src="src/app/icon.svg" width="64" height="64" alt=""><br>
  SYNAPSE
</h1>

<p align="center">
  <strong>A desktop IDE and a web lab for learning to code with AI.</strong>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> &nbsp;·&nbsp;
  <a href="#first-exercise">First exercise</a> &nbsp;·&nbsp;
  <a href="#agent-roles">Agent roles</a> &nbsp;·&nbsp;
  <a href="#research">Research</a>
</p>

**Once the tests pass, can you explain the fix and solve a similar problem on your own?** SYNAPSE lets you try the same task with different levels of help, review the changes and come back for a solo attempt.

![SYNAPSE Studio showing the original JavaScript file, a proposed edit and the Builder conversation](docs/screens/studio-review.png)

*Studio shows the diff before you apply an edit. This example uses an offline whitespace check on a sample project.*

## Quick start

Install Git and Node.js 22.12 or newer with npm. The first install downloads Electron.

```sh
git clone https://github.com/Reniyas717/SYNAPSE.git
cd SYNAPSE
npm ci
```

| Choose a workspace | Run from the repository root | Start here |
| --- | --- | --- |
| <img src="docs/icons/studio.svg" width="18" alt=""> **[Studio](docs/studio.md)** | `npm run studio` | On Windows, choose **Open project** and select a trusted folder. |
| <img src="docs/icons/lab.svg" width="18" alt=""> **[Web lab](docs/setup.md)** | `npm run dev` | Open [localhost:3000](http://localhost:3000) and choose **Explore demo**. |

> [!TIP]
> You can try both workspaces without an account. In the web lab, start **Binary search**, run the tests and open **Viva**. Explain why the search interval shrinks at each step. Finish the session and use **Replay** to revisit your edits. The demo uses sample history and ungraded questions.

## First exercise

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

## Agent roles

Choose a role beside the paperclip. Open **Choose model** to expand a provider, select an account or star a model. Each thread can use a different model.

| Role | What to ask for | Role | What to ask for |
| --- | --- | --- | --- |
| <img src="docs/icons/architect.svg" width="18" alt=""> **Architect** | Plan a change across files. | <img src="docs/icons/builder.svg" width="18" alt=""> **Builder** | Propose an implementation. |
| <img src="docs/icons/debugger.svg" width="18" alt=""> **Debugger** | Trace a failure to its cause. | <img src="docs/icons/tester.svg" width="18" alt=""> **Tester** | Write a test that reproduces it. |
| <img src="docs/icons/reviewer.svg" width="18" alt=""> **Reviewer** | Find defects and missed cases. | <img src="docs/icons/researcher.svg" width="18" alt=""> **Researcher** | Check assumptions against the attached code. |
| <img src="docs/icons/mentor.svg" width="18" alt=""> **Mentor** | Explain an unfamiliar concept. | <img src="docs/icons/examiner.svg" width="18" alt=""> **Examiner** | Run a viva on your implementation. |

Studio can reuse existing Codex, Claude Code and Antigravity sign-ins. Model access depends on your account. The [Studio guide](docs/studio.md) covers Groq, local Ollama models, offline checks and comparing two approaches in Agent Arena.

> [!WARNING]
> Cloud agents receive the conversation and attached code. Keep secrets out of both. Studio stores conversations and checkpoints in unencrypted local SQLite. Native CLI sessions can edit files directly and keep running during Ghost mode. Stop them before solo practice.

## Research

SYNAPSE grew out of Chris Lopes’s seminar report *AI-Powered Programming: Achieving Efficiency Without Compromising Learning*. The [proposed study](docs/study.md) asks whether students who use staged hints can solve a new problem unaided seven days later. The demo data illustrates the workflow. No participant results are reported.

[Project report](docs/Synapse-Report.docx) · [Presentation](docs/Synapse.pptx) · [Research protocol](docs/Research-Protocol.docx) · [Architecture and diagrams](docs/architecture.md) · [Requirements](docs/requirements.md) · [API](docs/api.md)
