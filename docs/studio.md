# Synapse Studio

## Run the Windows application
Extract the entire portable archive. Keep the executable alongside its resources and start Synapse Studio.exe. The preview is unsigned. From source, install Node 22.12 or newer and Git, run npm ci, then npm run studio. The first build requires the Electron runtime download. Run npm run studio:package on x64 Windows to produce the application folder under desktop/release.

## First project
1. Open a trusted folder. Use Ctrl+O to change projects, Ctrl+Shift+P for commands and Ctrl+S to save. The search panel returns the first matching line in each of up to 100 files.
2. Open a text file. Attach it with the paperclip. The active tab supplies its current buffer. Other attached files come from disk.
3. Choose Builder. With offline tools, try “remove trailing spaces” on a file containing trailing whitespace. The offline path uses deterministic checks. Review the diff and apply or reject it. History can restore earlier saved versions of existing files.
4. Open the terminal with Ctrl and the backtick key. It runs a native shell under your account. Start your own dev server and open the globe icon to view a local HTTP URL.
5. Start another thread with the plus button. Use Reviewer for a second opinion, Mentor for learning and Examiner for a project viva. The desktop viva uses text. The browser lab retains dictation and speech playback.

## Model access
Open Settings and choose Groq or Ollama. Groq uses an OS-encrypted API key and defaults to openai/gpt-oss-120b. Ollama expects a locally served model on port 11434 and defaults to qwen2.5-coder:7b. Override the model per thread. Requests use the selected source snapshots and prior conversation. Check for secrets before sharing. The researcher role works with project evidence and cannot browse.

Use Build to request edits. Learn suppresses patches and command suggestions. Research requests an independent check. Ghost mode hides conversations during practice. It does not block other apps. Thread history, file versions, activity and drafts reside in the local profile. SQLite history is not encrypted. Use a private OS account.

## Compare two models
Open the repository root and a saved file, then select Agent Arena. Choose two model IDs on the same provider and enter a task. Inspect the proposed changes before running tests. Arena creates a detached worktree per test against a clean HEAD and runs node --test with a 30-second timeout. Tests run with your OS permissions. An isolated checkout does not sandbox code. Dependencies are not installed automatically. Inspect retained comparison directories using git worktree list. Use git worktree remove on a clean comparison directory when finished.

## Transfer to the web dashboard
Open Study history and export a JSON summary. In web Progress, import the summary. For optional sync, apply migrations 001 through 004, set the same project's Supabase URL and public client key in Studio Settings, then sign in with your web account and explicitly sync. Records include mode, request duration, day, edit count, number of concepts and optional score. They exclude chat text and source files. Authentication and remote models require configuration.

## Verification
Run npm test, npm run studio:test and npm run studio:build. On Windows, npm run studio:smoke uses a temporary project and profile, applies and restores an offline edit, checks a real PowerShell calculation in xterm and opens Study history. Live model quality, account sync and academic effectiveness require separate evaluation.
