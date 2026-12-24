"use client";
import { type CSSProperties, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Airlock } from "./airlock";

const INTRO_SECONDS = 5;

export function GameLoader() {
  const pathname = usePathname();
  // The root layout survives navigation. Only a fresh home document plays the descent.
  const [visible, setVisible] = useState(() => pathname === "/");
  useEffect(() => {
    if (!visible) return;
    let lightweight = false;
    try {
      lightweight = localStorage.getItem("sz-lightweight") === "1";
    } catch {}
    const close = () => setVisible(false);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (lightweight || pathname !== "/" || motion.matches) {
      queueMicrotask(close);
      return;
    }
    // Keep keyboard input from activating the level picker behind the overlay.
    function guard(e: KeyboardEvent) {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key === "Tab" || e.key === "Enter" || e.key === " ") e.preventDefault();
    }
    // Also clean up if CSS finished before hydration or an animation was cancelled.
    const timer = window.setTimeout(close, INTRO_SECONDS * 1000 + 500);
    window.addEventListener("keydown", guard);
    motion.addEventListener("change", close);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", guard);
      motion.removeEventListener("change", close);
    };
  }, [pathname, visible]);
  if (!visible || pathname !== "/") return null;
  return (
    <div
      className="sz-loader sz-intro"
      style={{ "--intro-seconds": INTRO_SECONDS } as CSSProperties}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) setVisible(false);
      }}
    >
      <Airlock id="entry-" />
      <div className="sz-boot-panel" role="status" aria-atomic="true">
        <div className="sz-boot-title">
          STRATUM <span>ZERO</span>
        </div>
        <div className="sz-charge" aria-hidden="true">
          <span />
        </div>
        <div className="sz-boot-caption">
          Loading…
          <span className="sz-countdown" aria-hidden="true">
            <span>
              {Array.from({ length: INTRO_SECONDS }, (_, i) => (
                <span key={i}>00:{String(INTRO_SECONDS - i).padStart(2, "0")}</span>
              ))}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
