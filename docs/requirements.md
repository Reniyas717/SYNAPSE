# Software requirements specification

## Scope
A student uses a programming lab to practise algorithms with different levels of assistance. The intended deployment is a Next.js application with optional Supabase persistence. No instructor or administrator role exists in this release.

## Functional requirements
- FR1. A guest starts with marked sample history. An authenticated student sees only their own saved attempts. Verify separation by signing into two accounts in separate profiles.
- FR2. Before practice, choose independent, adaptive or unrestricted help. In independent mode, no mentor requests should be sent.
- FR3. Write a solution, run examples and inspect expected and actual results. A failed case must remain visible for correction.
- FR4. Ask for guidance and explain the result. Local prompts must never fabricate a numeric viva score.
- FR5. Finish an attempt to persist mode, hints, outcome and snapshots. Replay should recover the sequence of recorded edits.
- FR6. Open the roadmap and retry independently. Research exports must omit source code and separate assistance modes.
- FR7. Host a pair sum race and share its UUID. A third account must be unable to claim an occupied seat.

## Operating constraints
Use a modern desktop browser for the terminal. Microphone access is optional. Limited connectivity should leave local practice and text controls usable once the required assets are cached. Avoid private source files and credentials in exercises. The analytics are personal study aids and must not determine academic grades.

## Desktop extension acceptance
- FR8. Open a folder, edit multiple files, save and compare a checkpoint. Refuse a stale write after an external change.
- FR9. Start a Builder and Reviewer thread in parallel. Applying an edit requires review. Learning mode must suppress commands and patches.
- FR10. In Arena, test separate proposals against a clean Git baseline and confirm the original checkout is unchanged.
- FR11. Open the terminal, evaluate a command and verify the output appears. Confirm a preview cannot navigate the privileged renderer.
- FR12. Export a desktop summary and load it from web Progress. Inspect the JSON to confirm source and conversations are absent.
