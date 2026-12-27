import { StudioShell } from "@/components/studio/shell";
import { savedRoom } from "./actions";
import Room from "./room";
import "../studio.css";
import "./trap.css";
export const metadata = { title: "The Trap" };
export default async function Page() {
  return (
    <StudioShell view="trap">
      <Room initial={await savedRoom()} />
    </StudioShell>
  );
}
