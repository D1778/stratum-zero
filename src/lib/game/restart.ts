import { z } from "zod";
import { SPRINT_LENGTH } from "./rules";
export const restartInput = z.strictObject({
  sprintId: z.uuid(),
  attempted: z.number().int().min(0).max(SPRINT_LENGTH),
});
export type Restart = z.infer<typeof restartInput>;
export function restartCost(attempted: number) {
  return attempted;
}
export function canStart(current: Restart | null, restart?: Restart) {
  if (!current) return !restart;
  return restart?.sprintId === current.sprintId && restart.attempted === current.attempted;
}
