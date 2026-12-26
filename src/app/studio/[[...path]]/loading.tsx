"use client";
import { usePathname } from "next/navigation";
import { StudioShell } from "@/components/studio/shell";
import "../studio.css";
export default function StudioLoading() {
  const view = usePathname().split("/")[2] || "home";
  return (
    <StudioShell view={view}>
      <div role="status" className="sz-box studio-loading">
        <span className="sr-only">Loading Studio</span>
        <div className="sz-route-loading" />
        <div />
        <div />
        <div />
      </div>
    </StudioShell>
  );
}
