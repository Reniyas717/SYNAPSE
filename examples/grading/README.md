# Does 40 pass?

Open this folder in Studio. A mark of 40 or above should pass. Run `node --test grade.test.cjs` in the terminal. Two checks pass and the check for 40 fails on purpose.

Use a fresh Builder thread for each assisted mode. Choose a connected model and attach grade.cjs. Try Build last so you can keep using the original bug.

| Mode | Try this | What to look for |
| --- | --- | --- |
| Learn | 40 is the minimum passing mark. Ask me one question to help me spot the bug. No solution. | Predict what happens at exactly 40. No patch is offered. |
| Research | 40 is the minimum passing mark. State assumptions and design a boundary test. Do not edit. | Compare the proposed checks with the terminal results. |
| Ghost | Open Study history and select Start Ghost mode. Fix the comparison yourself, save and run the tests. | The agent panel is hidden. Select End solo practice to record the session. Undo your edit and save before trying Build. |
| Build | 40 is the minimum passing mark. Fix only the comparison in grade.cjs. | Review the diff, apply it and run the tests again. All three should pass. |

For a blind attempt, start with Ghost before reading any hints. Ghost hides Studio agents. It does not stop external tools or running CLI processes.
