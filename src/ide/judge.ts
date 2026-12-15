const ids: Record<string, number> = { c: 50, cpp: 54, java: 62 };
export const judge =
  process.env.NEXT_PUBLIC_JUDGE0_URL?.replace(/\/+$/, "") ||
  "https://ce.judge0.com";

export async function compiledRun(
  code: string,
  language: string,
  signal: AbortSignal,
): Promise<string> {
  if (
    !confirm(
      "Send this source and its tests to " +
        judge +
        " for compilation? Remove any private data first.",
    )
  ) {
    throw new Error("Compilation cancelled. No code was sent.");
  }
  if (!ids[language]) throw new Error("Select an executable file.");
  const response = await fetch(judge + "/submissions?wait=false", {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source_code: code, language_id: ids[language] }),
  });
  if (!response.ok)
    throw new Error(
      "Judge0 rejected the submission (" + response.status + ").",
    );
  const { token } = await response.json();
  for (let i = 0; i < 30; i++) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const status = await fetch(
      judge + "/submissions/" + encodeURIComponent(token),
      { signal, cache: "no-store" },
    );
    if (!status.ok) throw new Error("Unable to read the Judge0 result.");
    const result = await status.json();
    if (result.status.id <= 2) continue;
    if (result.status.id !== 3)
      throw new Error(
        result.compile_output ||
          result.stderr ||
          result.message ||
          result.status.description,
      );
    return result.stdout ?? "";
  }
  throw new Error("Judge0 timed out.");
}
