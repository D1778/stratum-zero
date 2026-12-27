import { StudioShell } from "@/components/studio/shell";
import {requireUser} from "@/lib/auth/session"
import Room from "./room";
import "../studio.css";
import "./trap.css";
export const metadata = { title: "The Trap" };
export default async function Page() {
  const user=await requireUser()
  return <StudioShell view="trap"><Room scope={user.id}/></StudioShell>
}