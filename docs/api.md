# API guide
## POST /api/mentor
Send JSON with an Authorization bearer token from Supabase Auth. The precise request schema and bounds live in src/mentor/protocol.ts. The client supplies task, current code, mode, conversation and interaction kind. A successful response contains a reply and a nullable score. Only the final viva turn is graded.

Missing authentication returns 401, malformed input 400, oversized declared content 413, throttling 429 and missing configuration 503. An upstream failure can return 502. The per-instance quota is not a distributed limit.

## Supabase
The client selects its own sessions ordered by creation time and inserts a UUID and payload on completion. The UI loads the most recent 150 attempts. The duels table supports host creation and participant reads. The race RPC takes a room UUID and finish boolean. False claims an available seat. True records the first participant to report passing. Polling refreshes room state.

## Privacy
Code sent for tutoring goes to Groq. Remote compilation and browser speech recognition may transmit inputs to other providers. Do not paste secrets. Local drafts survive sign-out on shared computers. Clear site data after use. History exports omit source, but stored replay frames include code.