"use client";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { ArcadeScene } from "./arcade-scene";
import { usePathname } from "next/navigation";

const INTRO_SECONDS = 3;

export function GameLoader() {
  const pathname = usePathname();
  const overlay = useRef<HTMLDivElement>(null);
  // The root layout survives navigation. Only a fresh home document plays the arena intro.
  const [visible, setVisible] = useState(() => pathname === "/");
  useEffect(() => {
    if (!visible) return;
    let lightweight = false;
    try {
      lightweight = localStorage.getItem("sz-lightweight") === "1";
    } catch {}
    const close = () => setVisible(false);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const finished =
      overlay.current && getComputedStyle(overlay.current).visibility === "hidden";
    if (finished || lightweight || pathname !== "/" || motion.matches) {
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
      ref={overlay}
      className="sz-loader sz-intro"
      style={{ "--intro-seconds": INTRO_SECONDS } as CSSProperties}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) setVisible(false);
      }}
    >
      <div className="sz-sky" aria-hidden="true" />
      <div className="sz-arcade">
        <div className="sz-boot-title" aria-hidden="true">
          STRATUM <span>ZERO</span>
        </div>
        <div className="sz-lives" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <svg key={i} viewBox="0 0 11 9" style={{ animationDelay: 0.36 + i * 0.88 + "s" }}>
              <path
                fill="currentColor"
                d="M1 0h3v1h1v1h1V1h1V0h3v1h1v3h-1v1H9v1H8v1H7v1H6v1H5V8H4V7H3V6H2V5H1V4H0V1h1z"
              />
            </svg>
          ))}
        </div>
        <ArcadeScene />
        <div className="sz-boot-panel" role="status" aria-atomic="true">
          <div className="sz-charge" aria-hidden="true">
            <span />
          </div>
          <div className="sz-boot-caption">
            Loading sprint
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
    </div>
  );
}
