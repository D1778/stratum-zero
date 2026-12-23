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
…1731 tokens truncated…  }
}
@keyframes sz-blink {
  0%,
  34%,
  40%,
  100% {
    transform: scaleY(1);
  }
  37% {
    transform: scaleY(0.08);
  }
}
@keyframes sz-thrust {
  to {
    transform: scaleY(0.68);
  }
}
@keyframes sz-scout {
  from {
    transform: translateY(-9px) rotate(-8deg);
  }
  to {
    transform: translateY(9px) rotate(9deg);
  }
}
@keyframes sz-launch-fade {
  0%,
  84% {
    opacity: 1;
    visibility: visible;
  }
  100% {
    opacity: 0;
    visibility: hidden;
  }
}
@keyframes sz-charge-up {
  0% {
    transform: scaleX(0.04);
  }
  45% {
    transform: scaleX(0.52);
  }
  75% {
    transform: scaleX(0.68);
  }
  100% {
    transform: scaleX(1);
  }
}
@keyframes sz-circuit {
  from {
    transform: translateX(-102%);
  }
  to {
    transform: translateX(181%);
  }
}
@keyframes sz-wait-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@media (max-height: 540px) and (orientation: landscape) {
  .sz-boot-panel {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 0 0 38px min(41vw, 75svh);
  }
  .sz-flight {
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: min(40vw, 72svh);
  }
  .sz-boot-title {
    font-size: clamp(20px, 5vw, 42px);
  }
  .sz-charge {
    width: min(38vw, 250px);
  }
  .sz-skip {
    justify-content: flex-end;
    padding: 0 6vw max(8px, env(safe-area-inset-bottom));
  }
}
@media (max-height: 480px) and (orientation: portrait) {
  .sz-flight {
    width: 42svh;
  }
  .sz-boot-panel {
    padding-bottom: 52px;
  }
  .sz-skip {
    padding-bottom: 6px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .sz-intro {
    display: none;
  }
  .sz-wait .sz-charge span {
    background: var(--portal-cyan);
  }
}
