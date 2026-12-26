import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { studioData } from "@/lib/db/queries/studio";
import { Studio } from "@/components/studio/studio";
import "../studio.css";
export const metadata = { title: "Studio" };
export default async function Page({ params }: { params: Promise<{ path?: string[] }> }) {
  const user = await requireUser();
  const [view = "home", slug, extra] = (await params).path ?? [];
  if (
    ![
      "home",
      "campaign",
      "code",
      "battle",
      "sports",
      "learn",
      "arcade",
      "labs",
      "interview",
      "mentor",
      "contests",
      "community",
      "achievements",
    ].includes(view) ||
    extra ||
    (slug && view !== "code")
  )
    notFound();
  const data = await studioData(view, slug, user);
  if (slug && !data.problem) notFound();
  return <Studio key={slug ?? view} data={data} />;
}
