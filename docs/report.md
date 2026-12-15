# SYNAPSE | Project report

## 1. Abstract
A program can pass a test even when its author cannot explain the solution. Synapse is a student programming environment that records both the outcome of a coding attempt and the assistance used during it. It combines executable exercises, optional AI tutoring, a short viva and scheduled independent recall. It implements a workflow proposed by Chris Lopes in AI-Powered Programming: Achieving Efficiency Without Compromising Learning. Its educational effectiveness remains an open research question.

## 2. Problem definition
Ordinary completion logs hide how a solution was obtained. An unrestricted assistant can give a complete answer before the learner has identified the relevant invariant. The project asks whether assistance can be varied while retaining evidence of independent work. It targets individual practice and supervised course experiments.

## 3. Design
The learner chooses an assistance policy before an attempt. Control disables the tutor. Adaptive mode requests progressive support. Unrestricted mode permits direct answers. The learner can edit a program, inspect failed cases and discuss it through text or speech. The initial reasoning step is encouraged, not enforced. Finishing records the observed test outcome, timestamps, hint count, optional viva score and bounded snapshots.

## 4. Implementation
Next.js renders the interface and authenticates tutor requests with Supabase. The server forwards validated requests to Groq. A separate local path provides ungraded practice when credentials are unavailable. A browser worker runs supported exercises and a WebContainer hosts the project shell. Compiled languages use an external judge. Drafts remain in the browser. Signed-in attempt histories are stored as JSON documents under owner-only database policies.

## 5. Worked example
For binary search, consider [2, 5, 9, 13, 18, 25, 31, 42, 58] and target 42. Comparing at indices 4 and 6 eliminates all but indices 7 and 8. Index 7 contains the target. The learner should explain why sorted order permits elimination and why the bounds must move past the midpoint. Empty input, singleton input, an absent value and both endpoints probe different boundary mistakes. In BugForge, returning immediately on equality fails to guarantee the first occurrence.

## 6. Evaluation
Inspect a passing and failing attempt, compare the replay with the submitted edits and verify that disabling assistance prevents mentor traffic. Test account isolation independently of the demo. The companion protocol specifies an experiment with delayed transfer as the primary endpoint. Sample dashboard values exercise the interface and provide no evidence for the hypothesis.

## 7. Limitations and extensions
Elapsed time includes idle time. A replay is a bounded sample of the active file. Browser tests and duel outcomes are client-reported, so a determined user can manipulate them. Voice support depends on the browser. ShadowCoder summarizes prior solo attempts. A stronger study would include an independent judge, blinded human scoring, a larger bank of matched tasks and a separately validated learner model.

## 8. Conclusion
Synapse makes assistance and verification visible in the same study record. The most informative next observation is whether the student can solve a new variant a week later without help.

## 9. Synapse Studio desktop extension
The same student can move from algorithm exercises to a local repository. The desktop application uses Electron, React, Monaco and a native pseudoterminal. A sandboxed renderer accesses a small set of operations through a preload bridge. SQLite keeps per-project conversations, previous text versions and activity records locally.

### Agent workflow
The student attaches selected files and chooses a role. Architect, Reviewer, Researcher, Mentor and Examiner explain or question. Builder, Debugger and Tester can also propose files. Threads can run concurrently. A model may request up to three additional reads or searches of the attached snapshots. Before any replacement, the editor compares the original with the file on disk. A conflicting save is refused. The user reviews terminal commands separately.

### Independent practice
Learn mode suppresses proposed edits and commands. Research mode asks the model for a check the student can perform. A viva uses the chosen files and the student's explanation. Ghost mode hides agent conversations during unaided practice. The unresolved topic list supports self-assessment. These are practice aids, not proof of mastery.

### Agent Arena
Two models on one provider receive the same task and active file. The student can inspect the returned patches and approve a Node test run in separate detached Git worktrees. The UI reports response time, changed files and test output. Worktrees isolate source changes but provide no process sandbox. Only trusted tests should run.

### Evaluation and privacy
The integration test used disposable files to exercise editor loading, a deterministic whitespace proposal, diff acceptance, history restoration, PowerShell output and the study view. Provider tests used simulated responses. The local JSON transfer includes session ID, UTC day, duration, mode, edit count, topic count and optional score. It excludes source code, project names and messages. Raw conversations and file history remain in the local profile. Time per agent record measures the request duration. It must not be interpreted as total human task time.
