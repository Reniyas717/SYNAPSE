# Synapse Studio

## Run the Windows application
Extract the entire portable archive. Keep the executable alongside its resources and start Synapse Studio.exe. The preview is unsigned. From source, install Node 22.12 or newer and Git, run npm ci, then npm run studio. The first build requires the Electron runtime download. Run npm run studio:package on x64 Windows to produce the application folder under desktop/release.

## First project
1. Open a trusted folder. Use Ctrl+O to change projects, Ctrl+Shift+P for commands and Ctrl+S to save. The search panel returns the first matching line in each of up to 100 files.
2. Open a text file. Attach it with the paperclip. The active tab supplies its current buffer. Other attached files come from disk.
3. Choose Builder. With offline tools, try “remove trailing spaces” on a file containing trailing whitespace. The offline path uses deterministic checks. Review the diff and apply or reject it. History can restore earlier saved versions of existing files.
4. Open the terminal with Ctrl and the backtick key. It runs a native shell under your account. Start your own dev server and open the globe icon to view a local HTTP URL.
5. Start another thread with the plus button. Use Reviewer for a second opinion, Mentor for learning and Examiner for a project viva. The desktop viva uses text. The browser lab retains dictation and speech playback.

## Work with agents

### Choose a model

Click **Choose model** on the welcome screen to set the default for new threads. In a project, click the model name under the composer to switch just that thread. Search across providers, star favorites or use the same picker on each side of Agent Arena.

Studio checks installed clients for existing sign-ins. For a new account, click **Sign in**, follow the provider instructions, then choose **Done · refresh**. ChatGPT uses Codex, Claude uses Claude Code and Google uses Antigravity (agy). Install the relevant client on this computer first. For Google, follow the [Antigravity CLI setup](https://antigravity.google/docs/cli/). Sign-in stays with the client. No API key is required for these routes. Your plan determines access and usage limits.

On Windows, Studio combines the default Codex login with connected Multi-Codex profiles. When a model appears in multiple profiles, use the account menu on its row before selecting the model. The thread remembers that profile. Switch default changes the standard Codex login only.

The Usage section shows remaining quota shared by each account across apps. Studio asks the installed Codex and Antigravity clients for limits and shows reset times in local time. Opening the picker reuses existing sign-ins. Refresh updates models and usage. An unavailable quota does not prevent model selection.

Codex and Antigravity can list models for your account. Claude offers Sonnet, Opus and Haiku aliases. Suggested models and presets are unverified. Refresh after changing plans or accounts.

### Native CLI sessions
Open a trusted folder and select **Native CLI** in the right pane. Pick Codex, Claude Code or Google / Gemini and press **Start session**. Leave the model field blank for the tool's default, or specify a model available on your account. Follow the tool's own login flow. Start more sessions with the plus button and use the tile button to view two or more sessions together.

These are real interactive processes. Each uses its own project trust, sign-in and command approvals. They share the working directory and can change files directly. Studio's attachment limits, Learn mode safeguards, checkpoint history and metrics apply only to Studio-managed actions. Switching to another tab leaves the process running. Stop sessions before changing projects, switching branches or starting Ghost practice.

The portable archive relies on separately installed CLIs. This Windows setup checks PATH and the SynapseStudio/tools folder in LocalAppData. For another Windows machine with Node and npm, use PowerShell to install the tools in that folder.

```powershell
npm.cmd install --prefix "$env:LOCALAPPDATA/SynapseStudio/tools" @openai/codex @anthropic-ai/claude-code
```

### Studio agents
For optional API connections, open **Settings → Advanced API settings**. Studio supports OpenAI, Anthropic, Gemini, Groq and local Ollama. API usage can incur separate charges. The operating system encrypts stored keys. Never paste secrets in chat.

On the first request to a cloud provider, confirm the conversation and selected files may be shared. Changing providers can send earlier messages to the new provider. Start a fresh thread to keep conversations separate. Model responses can propose edits and commands for approval. The Researcher works with supplied project evidence and cannot browse.

Use Build to request edits. Learn suppresses patches and command suggestions. Research requests an independent check. Ghost mode hides conversations during practice. It does not block other apps. SQLite keeps conversations and checkpoints in the local profile without encryption. Use a private OS account.

## Agent Arena
Open a saved file at a clean repository root. Select two providers and optional model IDs. Review the destination prompt and the proposed changes. Arena can run node --test in a detached Git worktree per patch with a 30-second timeout. Only trusted tests should run. Worktrees isolate changes but tests still have your OS permissions. Dependencies are not installed automatically. Inspect retained comparison directories with git worktree list.

## Transfer to the web dashboard
Open Study history and export a JSON summary. In web Progress, import the summary. For optional sync, apply migrations 001 through 004, set the same project's Supabase URL and public client key in Studio Settings, then sign in with your web account and explicitly sync. Records include mode, request duration, day, edit count, number of concepts and optional score. They exclude chat text and source files. Authentication and remote models require configuration.

## Verification
Run npm test, npm run studio:test and npm run studio:build. On Windows, npm run studio:smoke uses a temporary project and profile, applies and restores an offline edit, checks a real PowerShell calculation in xterm and opens Study history. Live model quality, account sync and academic effectiveness require separate evaluation.
