# Architecture
```mermaid
flowchart LR
 Student --> Lab[Next.js student UI]
 Lab --> Editor[Monaco and terminal]
 Editor --> Worker[Browser test runner]
 Editor -->|consent| Judge[Remote compiler]
 Lab -->|Bearer token| API[Next mentor route]
 API --> Groq
 Lab --> Auth[Supabase Auth]
 Lab --> DB[(Postgres with RLS)]
 Lab --> Local[(Browser drafts and demo)]
```

## Entity relationships
```mermaid
erDiagram
 USER ||--o{ SESSION : records
 USER ||--o{ DUEL : hosts
 USER o|--o{ DUEL : joins
 USER { uuid id PK }
 SESSION {
 uuid id PK
 uuid student FK
 jsonb payload
 timestamptz created_at
 }
 DUEL {
 uuid id PK
 uuid host FK
 uuid guest FK
 text challenge
 uuid winner
 timestamptz created_at
 }
```

## UML sequence
```mermaid
sequenceDiagram
 actor Student
 participant Lab
 participant Mentor
 participant Runner
 participant History
 Student->>Lab: Select challenge and mode
 Student->>Lab: Write an attempt
 opt Assistance enabled
 Lab->>Mentor: Submit code and question
 Mentor-->>Student: Guidance
 end
 loop Until satisfied
 Lab->>Runner: Execute tests
 Runner-->>Student: Case outcomes
 end
 Student->>Lab: Explain and finish
 Lab->>History: Record attempt
```

## Learning flow
```mermaid
flowchart TD
 Think --> Attempt --> Ask{Help enabled?}
 Ask -->|Yes| Hint --> Verify
 Ask -->|No| Verify
 Verify -->|Failed| Attempt
 Verify -->|Passed| Explain --> Finish --> Recall
```

## Desktop integration
```mermaid
flowchart LR
  A[Student] --> B[React and Monaco]
  B --> C[Restricted preload bridge]
  C --> D[Electron main]
  D --> E[Local project and Git worktrees]
  D --> F[PowerShell via ConPTY]
  D --> G[(SQLite)]
  D --> H[Selected file snapshots]
  H --> I[Offline analysis or Ollama or Groq]
  B --> J[Summary export or opt-in sync]
  J --> K[Web Progress]
```
