export type CoachTurn = { question: string; answer: string };
export async function coach(question: string, key: string, history: CoachTurn[] = []) {
  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: "You are a concise programming tutor. Give one small worked example, one hint and one follow-up exercise.",
            },
          ],
        },
        contents: [
          ...history.slice(-3).flatMap(({ question, answer }) => [
            { role: "user", parts: [{ text: question }] },
            { role: "model", parts: [{ text: answer }] },
          ]),
          { role: "user", parts: [{ text: question }] },
        ],
        generationConfig: { maxOutputTokens: 800 },
      }),
    },
  );
  if (response.status === 429)
    return {
      status: 429,
      error: "Gemini usage limit reached. Try later or use Code Arena hints.",
    } as const;
  if (!response.ok)
    return { status: 503, error: "Gemini is unavailable. Try Code Arena hints." } as const;
  const data = await response.json();
  const answer = data.candidates?.[0]?.content?.parts
    ?.filter((part: { thought?: boolean }) => !part.thought)
    .map((part: { text?: string }) => part.text)
    .join("\n")
    .trim();
  if (!answer)
    return { status: 503, error: "No response. Try rephrasing your question." } as const;
  return { answer: String(answer) };
}
