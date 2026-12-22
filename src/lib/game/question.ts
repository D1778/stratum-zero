import { z } from "zod";
export const types = ["mcq", "output_prediction", "debugging", "case_study"] as const;
export const categories = [
  "tech_gk",
  "current_affairs",
  "concepts",
  "output",
  "debug",
  "case_study",
] as const;
export const statuses = ["draft", "published", "retired"] as const;
export const languages = ["javascript", "typescript", "python", "java", "c", "sql"] as const;
const text = z
  .string()
  .trim()
  .min(1)
  .max(3000)
  .refine((s) => !s.includes("\0"));
export const submissionSchema = z.union([
  z.strictObject({ optionIndex: z.int().min(0).max(3) }),
  z.strictObject({ line: z.int().min(1).max(15) }),
]);
export const questionSchema = z
  .strictObject({
    id: z
      .string()
      .max(100)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    type: z.enum(types),
    category: z.enum(categories),
    status: z.enum(statuses),
    prompt: text,
    scenario: text.optional(),
    code: z
      .strictObject({
        language: z.enum(languages),
        source: z
          .string()
          .max(6000)
          .transform((s) => s.replace(/\r\n?/g, "\n").trimEnd())
          .refine(
            (s) => !!s && !s.includes("\0") && s.split("\n").length <= 15,
            "Enter 1–15 lines of code",
          ),
      })
      .optional(),
    options: z
      .array(text)
      .length(4)
      .refine((a) => new Set(a).size === 4, "Use four distinct options")
      .optional(),
    answer: submissionSchema,
    explanation: text,
    hint: text.optional(),
    tags: z
      .array(
        z
          .string()
          .trim()
          .min(1)
          .max(60)
          .regex(/^[^\x00]+$/),
      )
      .max(20),
    asOf: z.iso.date().optional(),
    expiresAt: z.iso.date().optional(),
  })
  .superRefine((q, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    const debug = q.type === "debugging";
    const expected = {
      mcq: ["tech_gk", "concepts", "current_affairs"],
      debugging: ["debug"],
      case_study: ["case_study"],
      output_prediction: ["output"],
    };
    if (!expected[q.type].includes(q.category))
      issue("category", "Category does not match type");
    if ((debug || q.type === "output_prediction") !== !!q.code)
      issue(
        "code",
        "Code belongs only on debugging and output questions and is required there",
      );
    if (debug === !!q.options)
      issue("options", debug ? "Remove options" : "Provide four options");
    if ("line" in q.answer) {
      if (!debug || !q.code?.source.split("\n")[q.answer.line - 1]?.trim())
        issue("answer", "Choose a nonempty buggy line");
    } else if (debug) issue("answer", "A debugging answer must specify a line");
    const words = q.scenario?.split(/\s+/).length ?? 0;
    if (q.type === "case_study" ? words < 80 || words > 150 : !!words)
      issue("scenario", "Use an 80–150 word scenario for case studies only");
    if (q.category === "current_affairs") {
      if (!q.asOf || q.asOf < "0001-01-01" || q.asOf > "9999-06-30")
        issue("asOf", "Provide the verification date");
      if (q.expiresAt && q.asOf && q.expiresAt <= q.asOf)
        issue("expiresAt", "Expiry must be after the verification date");
    } else if (q.asOf || q.expiresAt) issue("asOf", "Dates are only for current affairs");
  })
  .transform((q) => {
    if (q.asOf && !q.expiresAt)
      q.expiresAt = new Date(Date.parse(q.asOf) + 180 * 86400000).toISOString().slice(0, 10);
    return q;
  });
export type Question = z.infer<typeof questionSchema>;
export type Category = Question["category"];
export const packSchema = z
  .array(questionSchema)
  .min(1)
  .max(300)
  .refine((a) => new Set(a.map((q) => q.id)).size === a.length, "Duplicate question IDs");
