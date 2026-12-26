"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp, GripHorizontal } from "lucide-react";

const key = "sz-test-panel";
const clamp = (n: number) => Math.max(20, Math.min(56, Math.round(n)));
export function TestPanel({
  editor,
  actions,
  verdict,
  children,
}: {
  editor: ReactNode;
  actions: ReactNode;
  verdict?: string;
  children: ReactNode;
}) {
  const [height, setHeight] = useState(32);
  const [open, setOpen] = useState(true);
  const container = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; start: number; size: number } | null>(null);
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(key));
      if (saved >= 20 && saved <= 56) setHeight(saved);
      setOpen(localStorage.getItem(key + "-hidden") !== "1");
    } catch {}
  }, []);
  function resize(n: number) {
    const h = clamp(n);
    setHeight(h);
    try {
      localStorage.setItem(key, String(h));
    } catch {}
  }
  function toggle() {
    setOpen(!open);
    try {
      localStorage.setItem(key + "-hidden", open ? "1" : "0");
    } catch {}
  }
  return (
    <div className="sz-console" ref={container}>
      <div className="sz-console-source">{editor}</div>
      {open && (
        <div
          className="sz-console-grip"
          role="separator"
          tabIndex={0}
          aria-label="Resize test cases and output"
          aria-controls="sz-test-output"
          aria-orientation="horizontal"
          aria-valuemin={20}
          aria-valuemax={56}
          aria-valuenow={height}
          aria-valuetext={height + "% output"}
          title="Drag up or down · Double-click to reset"
          onPointerDown={(e) => {
            if (e.button !== 0 || !container.current) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            e.currentTarget.focus({ preventScroll: true });
            drag.current = {
              y: e.clientY,
              start: height,
              size: container.current.clientHeight,
            };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
            setHeight(clamp(d.start + (100 * (d.y - e.clientY)) / d.size));
          }}
          onLostPointerCapture={() => {
            drag.current = null;
            resize(height);
          }}
          onDoubleClick={() => resize(32)}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 10 : 2;
            const keys: Record<string, number> = {
              ArrowUp: height + step,
              ArrowDown: height - step,
              Home: 20,
              End: 56,
              Enter: 32,
            };
            if (Object.hasOwn(keys, e.key)) {
              e.preventDefault();
              resize(keys[e.key]);
            }
          }}
        >
          <GripHorizontal aria-hidden="true" />
        </div>
      )}
      <div className="sz-console-bar">
        <button
          type="button"
          aria-controls="sz-test-output"
          aria-expanded={open}
          onClick={toggle}
        >
          {open ? <ChevronDown size={16} /> : <ChevronUp size={16} />}Tests &amp; output
        </button>
        {!open && verdict && <small role="status">{verdict}</small>}
        <div
          onClickCapture={() => {
            setOpen(true);
            if (body.current) body.current.scrollTop = 0;
          }}
        >
          {actions}
        </div>
      </div>
      <div
        id="sz-test-output"
        className="sz-console-body"
        hidden={!open}
        ref={body}
        style={{ height: height + "%" }}
      >
        {children}
      </div>
    </div>
  );
}
