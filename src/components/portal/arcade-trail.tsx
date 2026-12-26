"use client";
import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";

export function ArcadeTrail() {
  const [paused, setPaused] = useState(true);
  useEffect(() => {
    try {
      setPaused(
        localStorage.getItem("sz-trail-paused") === "1" ||
          localStorage.getItem("sz-lightweight") === "1",
      );
    } catch {}
  }, []);
  const label = paused ? "Play arcade background" : "Pause arcade background";
  return (
    <button
      className="arcade-toggle"
      type="button"
      aria-label={label}
      title={label}
      data-paused={paused}
      onClick={() => {
        setPaused(!paused);
        try {
          localStorage.setItem("sz-trail-paused", paused ? "0" : "1");
        } catch {}
      }}
    >
      {paused ? <Play size={16} /> : <Pause size={16} />}
    </button>
  );
}
