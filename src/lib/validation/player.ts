import { z } from "zod";
import { signUpSchema } from "./auth";

export const settings = z
  .strictObject({
    displayName: signUpSchema.shape.name.optional(),
    soundEnabled: z.boolean().optional(),
    selectedLevel: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  })
  .refine((value) => Object.keys(value).length > 0);

export const filters = z.strictObject({
  level: z.enum(["1", "2", "3"]).default("1").transform(Number),
  range: z.enum(["week", "all"]).default("all"),
});
export const historyPage = z
  .string()
  .regex(/^[1-9]\d{0,5}$/)
  .default("1")
  .transform(Number);
export const pageSize = 10;
export function weekStart(now: Date) {
  const date = new Date(now);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date;
}
