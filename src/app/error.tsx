"use client";
import { CircleAlert } from "lucide-react";
import Link from "next/link";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="status-screen">
      <CircleAlert aria-hidden />
      <h1>Couldn’t load this page</h1>
      <p role="alert">Check your connection and try again.</p>
      <button className="button primary" onClick={reset}>
        Try again
      </button>
      <Link href="/" className="button">
        Back to levels
      </Link>
    </main>
  );
}
