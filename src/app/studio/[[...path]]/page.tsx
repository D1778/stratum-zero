import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { studioData } from "@/lib/db/queries/studio";
import { Studio } from "@/components/studio/studio";
import "../studio.css";
export const metadata = { title: "Studio" };
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const [view = "home", slug, extra] = (await params).path ?? [];
  if (
    ![
      "home",
      "campaign",
      "code",
      "saved",
      "battle",
      "sports",
      "analytics",
      "rewards",
      "courts",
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
  const data = await studioData(
    view,
    slug,
    user,
    view === "community" ? await searchParams : {},
  );
  if (slug && !data.problem) notFound();
  return <Studio key={slug ?? view} data={data} />;
}
