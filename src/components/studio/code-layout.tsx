"use client";
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { GripVertical, Maximize, Minimize } from "lucide-react";

const preference = "sz-code-split";
const clamp = (n: number) => Math.min(65, Math.max(25, Math.round(n)));
export function CodeLayout({
  question,
  children,
}: {
  question: ReactNode;
  children: ReactNode;
}) {
  const [ratio, setRatio] = useState(40);
  const [full, setFull] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const split = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const media = window.matchMedia("(max-width:760px)");
    function update() {
      setNarrow(media.matches);
    }
    update();
    media.addEventListener("change", update);
    try {
      const stored = Number(localStorage.getItem(preference));
      if (stored >= 25 && stored <= 65) setRatio(clamp(stored));
    } catch {}
    function changed() {
      if (!document.fullscreenElement) {
        setFull(false);
        toggle.current?.focus({ preventScroll: true });
      }
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape" && !document.fullscreenElement) setFull(false);
    }
    document.addEventListener("fullscreenchange", changed);
    document.addEventListener("keydown", escape);
    return () => {
      media.removeEventListener("change", update);
      document.removeEventListener("fullscreenchange", changed);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  function resize(size: number) {
    const n = clamp(size);
    setRatio(n);
    try {
      localStorage.setItem(preference, String(n));
    } catch {}
  }
  function maximize() {
    if (full) {
      setFull(false);
      if (document.fullscreenElement === panel.current)
        void document.exitFullscreen().catch(() => {});
    } else {
      setFull(true);
      // Keep the viewport layout when native fullscreen is unavailable.
      void panel.current?.requestFullscreen?.().catch(() => {});
    }
  }
  return (
    <div
      className="sz-code-layout"
      ref={split}
      data-full={full}
      style={{ "--fraction": ratio / 100, "--question": ratio + "%" } as CSSProperties}
    >
      <section id="sz-question" className="sz-box">
        {question}
      </section>
      <div
        className="sz-divider"
        role="separator"
        aria-label="Resize question and editor"
        aria-controls="sz-question"
        aria-orientation={narrow ? "horizontal" : "vertical"}
        aria-valuenow={ratio}
        aria-valuemin={25}
        aria-valuemax={65}
        aria-valuetext={ratio + "% question"}
        tabIndex={0}
        title="Drag to resize · Double-click to reset"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.focus({ preventScroll: true });
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId) || !split.current) return;
          const b = split.current.getBoundingClientRect();
          const value = narrow
            ? (e.clientY - b.top - 15) / Math.max(600, window.innerHeight * 0.9)
            : (e.clientX - b.left) / b.width;
          setRatio(clamp(value * 100));
        }}
        onLostPointerCapture={() => resize(ratio)}
        onDoubleClick={() => resize(40)}
        onKeyDown={(e) => {
          const delta = e.shiftKey ? 10 : 2;
          const keys: Record<string, number> = {
            Home: 25,
            End: 65,
            Enter: 40,
            [narrow ? "ArrowUp" : "ArrowLeft"]: ratio - delta,
            [narrow ? "ArrowDown" : "ArrowRight"]: ratio + delta,
          };
          if (Object.hasOwn(keys, e.key)) {
            e.preventDefault();
            resize(keys[e.key]);
          }
        }}
      >
        <GripVertical size={16} aria-hidden="true" />
      </div>
      <section ref={panel} className="sz-box sz-code-panel" aria-label="Code editor">
        <button
          type="button"
          ref={toggle}
          className="sz-maximize"
          title={full ? "Exit fullscreen (Esc)" : "Fullscreen editor"}
          aria-label={full ? "Exit fullscreen" : "Fullscreen editor"}
          onClick={maximize}
        >
          {full ? <Minimize size={18} /> : <Maximize size={18} />}
        </button>
        {children}
      </section>
    </div>
  );
}
