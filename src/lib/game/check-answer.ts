import { submissionSchema, type Question } from "./question";
export function shuffleOptions(random: () => number) {
  const order = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
function valid(order: readonly number[] | null): order is readonly number[] {
  return !!order && order.length === 4 && [0, 1, 2, 3].every((i) => order.includes(i));
}
// optionOrder[displayed position] is the original option index saved with the item.
export function checkAnswer(
  q: Question,
  submission: unknown,
  optionOrder: readonly number[] | null,
) {
  const s = submissionSchema.safeParse(submission);
  if (!s.success) return false;
  if ("line" in q.answer) return "line" in s.data && q.answer.line === s.data.line;
  return (
    "optionIndex" in s.data &&
    valid(optionOrder) &&
    optionOrder[s.data.optionIndex] === q.answer.optionIndex
  );
}
export function playerQuestion(q: Question, order: readonly number[] | null) {
  const { id, level, type, category, prompt, scenario, code, options } = q;
  if (options && !valid(order)) throw new Error("Missing option order");
  return {
    id,
    level,
    type,
    category,
    prompt,
    scenario,
    code,
    options: options && order?.map((i) => options[i]),
  };
}
