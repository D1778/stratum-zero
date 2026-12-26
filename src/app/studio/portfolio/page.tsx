import { requireUser } from "@/lib/auth/session";
import { readPortfolio, stats } from "@/lib/db/queries/portfolio";
import { initial } from "@/lib/portfolio";
import { StudioShell } from "@/components/studio/shell";
import { Editor } from "./editor";
import "../studio.css";
import "./portfolio.css";
export const metadata = { title: "Developer portfolio" };
export default async function Page() {
  const u = await requireUser();
  const [saved, activity] = await Promise.all([readPortfolio(u.id, true), stats(u.id)]);
  return (
    <StudioShell view="portfolio">
      <Editor
        seed={saved?.profile ?? initial(u.name)}
        published={saved?.slug ?? ""}
        stats={activity}
      />
    </StudioShell>
  );
}
