# Synapse

[![Verify](https://github.com/Reniyas717/SYNAPSE/actions/workflows/verify.yml/badge.svg)](https://github.com/Reniyas717/SYNAPSE/actions/workflows/verify.yml)

A programming lab for a simple question. After the tests pass, can you explain your solution and solve a related problem without help?

## Desktop IDE

Run **npm ci** and **npm run studio** with Node 22.12 or newer. Open a trusted local project, attach source files to a thread and inspect proposed changes in Monaco. Open **Choose model** to browse ChatGPT / Codex, Claude Code and Google / Antigravity accounts together. Sign in, star models and switch per thread or compare two in Agent Arena. See [Studio setup](docs/studio.md). Groq, Ollama and offline checks remain available. The native terminal, Git panel and SQLite history stay on the desktop.

[Desktop setup, controls and model configuration](docs/studio.md) ? [Architecture](docs/architecture.md)

## Try the web lab

Use Node 22. Run these commands and open [localhost:3000](http://localhost:3000).

```sh
npm ci
npm run dev
```

Choose **Explore demo** for local practice with sample history. Start with Binary search, run the tests and open Viva. Finish the session, inspect Replay and try a solo check from Roadmap. Demo prompts are ungraded. [Installation and cloud setup](docs/setup.md) covers Supabase, Groq, Vercel and Docker.

## What students can do

- Choose independent, adaptive or unrestricted help. Practise search, pair sums, peak counting and a deliberately defective first-match implementation.
- Work with six language starters, a multi-file editor, public GitHub file import and a browser shell for React, Vue and Express projects.
- Review study points, streaks, topic performance and changes to code. Schedule recall on days 1, 3 and 7.
- Sign in for Groq feedback, three-question voice-assisted vivas, personal plans, simulated peer responses and private two-player races.
- Compare personal outcomes across modes. Export CSV or print to PDF. Scores and peer simulations are formative and can be wrong.

## Project materials

[Editable report](docs/Synapse-Report.docx) · [Presentation](docs/Synapse.pptx) · [Research protocol](docs/Research-Protocol.docx) · [Requirements](docs/requirements.md) · [Architecture, UML and ER diagrams](docs/architecture.md) · [API](docs/api.md)

The workflow comes from Chris Lopes’s seminar report *AI-Powered Programming: Achieving Efficiency Without Compromising Learning*. The study is proposed. No sample record represents a research participant.

## Development

Next.js, TypeScript, Monaco, WebContainers, Supabase and Groq. See [contributing](CONTRIBUTING.md) and [release notes](CHANGELOG.md).

## Inside the lab

![Synapse landing screen](docs/screens/home.png)

![Binary search in the editor](docs/screens/editor.png)

![Demo study history](docs/screens/progress.png)

[Mobile practice view](docs/screens/phone.png)
