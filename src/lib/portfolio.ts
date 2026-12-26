import { z } from "zod";
export const handle = z.string().regex(/^[a-z0-9][a-z0-9-]{2,29}$/);
const link = z.union([
  z.literal(""),
  z
    .url({ protocol: /^https$/ })
    .max(400)
    .refine((v) => {
      if (!URL.canParse(v) || !/^https:\/\//i.test(v)) return false;
      const u = new URL(v);
      return !u.username && !u.password;
    }),
]);
export const portfolio = z.object({
  name: z.string().trim().min(1).max(80),
  handle: z.string().max(30),
  headline: z.string().max(120),
  bio: z.string().max(800),
  github: z.string().regex(/^[a-zA-Z0-9-]{0,39}$/),
  photo: link,
  education: z.string().max(800),
  experience: z.string().max(1500),
  credentials: z.string().max(800),
  skills: z.string().max(350),
  theme: z.enum(["Midnight", "Paper"]),
  activity: z.boolean(),
  projects: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(90),
        description: z.string().max(500),
        repo: link,
        demo: link,
      }),
    )
    .max(8),
});
export type Profile = z.infer<typeof portfolio>;
export function initial(name: string): Profile {
  return {
    name,
    handle: "",
    headline: "",
    bio: "",
    github: "",
    photo: "",
    education: "",
    experience: "",
    credentials: "",
    skills: "",
    theme: "Midnight",
    activity: false,
    projects: [],
  };
}
export type Stats = {
  solved: number;
  badges: string[];
  languages: { name: string; count: number }[];
  days: number[];
};
