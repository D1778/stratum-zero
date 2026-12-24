import { Check } from "lucide-react";
import type { Question } from "@/lib/game/question";
import type { playerQuestion } from "@/lib/game/check-answer";
export function QuestionCard({
  question: q,
  correct,
}: {
  question: ReturnType<typeof playerQuestion>;
  correct?: Question["answer"];
}) {
  return (
    <section className="question-card">
      <h3>{q.prompt}</h3>
      {q.scenario && <p>{q.scenario}</p>}
      {q.code && (
        <div className="snippet">
          <small>{q.code.language}</small>
          <pre>
            {q.code.source.split("\n").map((line, i) => {
              const right = correct && "line" in correct && correct.line === i + 1;
              return (
                <span key={i} className={right ? "right" : ""}>
                  <b>{i + 1}</b>
                  {line}
                  {right && <Check aria-label="Correct line" size={16} />}
                </span>
              );
            })}
          </pre>
        </div>
      )}
      {q.options && (
        <div className="options">
          {q.options.map((text, i) => {
            const right = correct && "optionIndex" in correct && correct.optionIndex === i;
            return (
              <div className={right ? "right" : ""} key={i}>
                <b>{"ABCD"[i]}</b>
                {text}
                {right && <Check aria-label="Correct option" size={18} />}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
