"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronsRight } from "lucide-react";
import { FlightCrew } from "./flight-crew";

export function GameLoader({ intro = false }: { intro?: boolean }) {
  const pathname = usePathname();
  // The root layout survives navigation. Play the greeting only on a fresh home document.
  const [visible, setVisible] = useState(() => !intro || pathname === "/");
  const [quiet, setQuiet] = useState(false);
  useEffect(() => {
    if (!visible) return;
    let lightweight = false;
    try {
      lightweight = localStorage.getItem("sz-lightweight") === "1";
    } catch {}
    if (lightweight) {
      queueMicrotask(() => {
        if (intro) setVisible(false);
        else setQuiet(true);
      });
      return;
    }
    if (!intro) return;
    const close = () => setVisible(false);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (pathname !== "/" || motion.matches) {
      queueMicrotask(close);
      return;
    }
    function skip(e: KeyboardEvent) {
      if (e.key === "Tab" || e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        if (e.key !== "Tab") e.preventDefault();
        close();
      }
    }
    // Also clean up if CSS finished before hydration or an animation was cancelled.
    const timer = window.setTimeout(close, 3000);
    window.addEventListener("keydown", skip);
    motion.addEventListener("change", close);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", skip);
      motion.removeEventListener("change", close);
    };
  }, [intro, pathname, visible]);
  if (!visible || (intro && pathname !== "/")) return null;
  return (
    <div
      className={intro ? "sz-loader sz-intro" : "sz-loader sz-wait"}
      data-quiet={quiet}
      onAnimationEnd={
        intro
          ? (e) => {
              if (e.target === e.currentTarget) setVisible(false);
            }
          : undefined
      }
    >
      <div className="sz-space" aria-hidden="true">
        <div className="sz-floor" />
      </div>
      <div className="sz-boot-panel" role="status" aria-atomic="true">
        <FlightCrew id={intro ? "greeting-" : "transit-"} />
        <div className="sz-boot-title">
          STRATUM <span>ZERO</span>
        </div>
        <div className="sz-charge" aria-hidden="true">
          <span />
        </div>
        <div className="sz-boot-caption">
          {intro ? "Powering up" : "Loading"}
          <span aria-hidden="true">
            <i>.</i>
            <i>.</i>
            <i>.</i>
          </span>
        </div>
      </div>
      {intro && (
        <button type="button" className="sz-skip" onClick={() => setVisible(false)}>
          <span>
            Skip intro <ChevronsRight size={18} aria-hidden="true" />
          </span>
        </button>
      )}
    </div>
  );
}
