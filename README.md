For my friend Kupo Lopes.

# SYNAPSE

SYNAPSE is a desktop coding environment and a web practice lab for students.

**Once the tests pass, can you explain the fix and solve a similar problem on your own?**

In **Studio**, open a local project, attach a file to an agent thread and review proposed changes side by side. In the **web lab**, solve short challenges, answer viva questions and replay your attempts.

![Studio showing a proposed edit to search.js with the original code on the left, the revision on the right and the Builder conversation beside it](docs/screens/studio-review.png)

*Studio reviewing a whitespace change in a sample project. This example uses the built-in offline checks.*

## Try the web lab without an account

Use Node.js 22.12 or newer and npm. From the repository root, run these commands.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000), choose **Explore demo** and start **Binary search**. Run the tests, then open **Viva** and explain why your search interval gets smaller on every step. Finish the session and open **Replay** to see how your solution changed.

The demo uses sample history and ungraded questions. [Web setup](docs/setup.md) covers signed-in features, cloud services and which languages use a remote compiler.

## Run Studio on Windows

Install Git and the Node.js version above. Run `npm ci` once if you skipped the web setup. The first install downloads Electron.

```sh
npm run studio
```

Choose **Open project**, select [examples/grading](examples/grading) and open `grade.cjs`. In Studio's terminal, run the tests from that folder.

```sh
node --test grade.test.cjs
```

A mark of 40 should pass. The tests for 39 and 41 pass, but the test for 40 fails on purpose. Predict why before editing the comparison. Save your change and run the tests again. All three should pass.

### Skills to practise

| Mode | Skill | Try it on the grading bug |
| --- | --- | --- |
| Ghost | Independent debugging | Open **Study history → Start Ghost mode**. Fix the bug without agent hints and explain your choice. |
| Learn | Reasoning about conditions | Predict the result at exactly 40. Ask for a hint, then trace the expression yourself. |
| Research | Test design | Decide what should happen just below, at and above the cutoff. Compare your predictions with the test results. |
| Build | Code review | Attach the original file to a Builder thread. Review the proposed diff and check whether it changes any other behaviour. |

Start with Ghost for a blind attempt. The [exercise guide](examples/grading/README.md) explains how to repeat the exercise in each mode.

## Work with agents

Choose a role beside the paperclip. **Architect** plans a change, **Builder** proposes edits and **Reviewer** looks for missed cases. Use **Examiner** to practise defending your implementation. Each thread can use a different model.

Open **Choose model** and expand a provider to see its models and account options. Studio can reuse existing Codex, Claude Code and Antigravity sign-ins. Model access depends on your account. Offline tools run local pattern checks. See [Studio setup](docs/studio.md) for provider configuration, Agent Arena and study history.

**Only open trusted projects.** Cloud agents receive the conversation and attached code. Keep secrets out of both. Studio stores conversations and checkpoints locally in unencrypted SQLite. Native CLI sessions can edit files directly under your OS account and keep running when you enter Ghost mode. Stop them before solo practice.

## Project and research

This project grew out of Chris Lopes's seminar report *AI-Powered Programming: Achieving Efficiency Without Compromising Learning*. The [research protocol](docs/Research-Protocol.docx) describes a proposed study. Demo sessions are examples and provide no evidence of learning outcomes.

[Project report](docs/Synapse-Report.docx) · [Slides](docs/Synapse.pptx) · [Architecture and diagrams](docs/architecture.md) · [Requirements](docs/requirements.md) · [API](docs/api.md) · [Contributing](CONTRIBUTING.md) · [Release notes](CHANGELOG.md)
