import { createClient } from "@supabase/supabase-js";
import { messages } from "../../../mentor/prompts";
import { isRequest, VIVA_LENGTH } from "../../../mentor/protocol";

const failure = (status: number) =>
  Response.json({ error: "Mentor unavailable" }, { status });

// This limit protects a single warm instance. Groq enforces the project-wide quota.
const windows = new Map<string, { count: number; end: number }>();

function hasQuota(id: string) {
  const now = Date.now();
  for (const [user, entry] of windows) {
    if (entry.end <= now) windows.delete(user);
  }
  const entry = windows.get(id) ?? { count: 0, end: now + 60000 };
  windows.set(id, entry);
  return ++entry.count <= 10;
}

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const key = process.env.GROQ_API_KEY;
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return failure(401);
  if (!key || !url || !anon) return failure(503);
  if (Number(request.headers.get("content-length")) > 100000)
    return failure(413);
  const payload: unknown = await request.json().catch(() => null);
  if (!isRequest(payload)) return failure(400);
  try {
    const client = createClient(url, anon, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await client.auth.getUser(token);
    if (error || !data.user) return failure(401);
    if (!hasQuota(data.user.id)) return failure(429);
    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
          response_format: { type: "json_object" },
          max_completion_tokens: 2048,
          temperature: 0.2,
          messages: messages(payload),
        }),
      },
    );
    if (!response.ok) return failure(response.status === 429 ? 429 : 502);
    const result = await response.json();
    const { reply, score } = JSON.parse(result.choices[0].message.content);
    if (typeof reply !== "string" || !reply.trim()) return failure(502);
    const grading =
      payload.kind === "viva" && payload.history.length === VIVA_LENGTH;
    if (grading && (!Number.isInteger(score) || score < 0 || score > 100))
      return failure(502);
    return Response.json({
      reply: reply.slice(0, 3000),
      score: grading ? score : null,
    });
  } catch {
    return failure(502);
  }
}
