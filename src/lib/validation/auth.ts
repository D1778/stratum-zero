import { z } from "zod";

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .max(254, "Email is too long.")
    .pipe(z.email({ error: "Enter a valid email address." })),
  password: z.string().min(1, "Enter your password.").max(128, "Use 128 characters or fewer."),
});
export const signUpSchema = signInSchema.extend({
  name: z
    .string()
    .trim()
    .min(1, "Enter your display name.")
    .max(50, "Use 50 characters or fewer."),
  password: z
    .string()
    .min(8, "Use at least 8 characters.")
    .max(128, "Use 128 characters or fewer."),
});
