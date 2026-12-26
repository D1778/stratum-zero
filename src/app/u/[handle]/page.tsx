import { notFound } from "next/navigation";
import { readPortfolio, stats } from "@/lib/db/queries/portfolio";
import { Card, Share } from "../../studio/portfolio/card";
import "../../studio/portfolio/portfolio.css";
export const dynamic = "force-dynamic";
export const metadata = { title: "Developer portfolio", robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ handle: string }> }) {
  const row = await readPortfolio((await params).handle);
  if (!row?.profile) notFound();
  return (
    <main className="pf-public">
      <Card p={row.profile} stats={row.profile.activity ? await stats(row.id) : undefined} />
      <Share slug={row.slug} />
    </main>
  );
}
