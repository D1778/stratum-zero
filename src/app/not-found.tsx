import Link from "next/link";
import { Compass } from "lucide-react";
export const metadata = { title: "Page not found" };
export default function NotFound() {
  return (
    <main className="status-screen">
      <Compass aria-hidden />
      <span className="eyebrow">Error 404</span>
      <h1>Page not found</h1>
      <p>Check the address or return to the level picker.</p>
      <Link className="button primary" href="/">
        Choose a level
      </Link>
    </main>
  );
}
