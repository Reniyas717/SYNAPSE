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