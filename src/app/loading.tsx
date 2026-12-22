import { Layers3 } from "lucide-react";
export default function Loading() {
  return (
    <main className="status-screen" aria-busy="true">
      <Layers3 aria-hidden />
      <p role="status">Loading Stratum Zero…</p>
    </main>
  );
}
