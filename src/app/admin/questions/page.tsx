import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/auth/profile";
import { listQuestions } from "@/lib/db/queries/questions";
import { Bank } from "./bank";
import "./bank.css";
export const metadata = { title: "Question bank" };
export default async function Questions() {
  const user = await requireUser();
  if (!isAdmin(user, process.env.ADMIN_EMAILS)) redirect("/play");
  return <Bank initial={await listQuestions()} />;
}
