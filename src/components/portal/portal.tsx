"use client";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { duration, frameBudget, quality } from "./physics";
import { createRenderer } from "./renderer";
import { whoosh } from "./sound";

export function Portal({
  destination,
  audio,
  muted,
  finish,
}: {
  destination: RefObject<HTMLDivElement | null>;
  muted: boolean;
  audio: RefObject<AudioContext | null>;
  finish: () => void;
}) {
  const screen = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const container = screen.current!,
      target = destination.current!;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection?.saveData;
    let tier = quality(innerWidth, navigator.hardwareConcurrency || 4, !!saveData);
    const render = preference.matches ? null : createRenderer(canvas.current!);
    const context = muted ? null : audio.current;
    const stop = context && context.state !== "closed" ? whoosh(context) : undefined;
    let id = 0,
      slow = 0,
      frames = 0,
      worst = 0,
      total = 0;
    const start = performance.now();
    let last = start;
    const end = () => {
      cancelAnimationFrame(id);
      target.style.clipPath = "none";
      target.style.removeProperty("opacity");
      if (process.env.NODE_ENV === "development" && frames) {
        console.info(
          "[portal]",
          JSON.stringify({
            tier,
            frames,
            averageMs: +(total / frames).toFixed(2),
            worstMs: +worst.toFixed(2),
          }),
        );
      }
      finish();
    };
    function paint(now: number) {
      const ms = Math.max(0, now - start),
        dt = Math.max(0, now - last);
      if (!render || preference.matches) {
        container.classList.add("no-sparks");
        target.style.clipPath = "none";
        target.style.opacity = String(Math.min(1, ms / 300));
        if (ms >= 300) return end();
      } else {
        if (dt > 0) {
          frames++;
          total += dt;
          worst = Math.max(dt, worst);
          ({ tier, slow } = frameBudget(tier, slow, dt));
        }
        if (ms >= duration) return end();
        const ring = render(ms, dt, tier)!;
        target.style.clipPath = ms >= 1350 ? "none" : "circle(" + ring.clip + "px at 50% 50%)";
        container.style.opacity = String(ring.progress * 0.4);
      }
      last = now;
      id = requestAnimationFrame(paint);
    }
    paint(start);
    return () => {
      cancelAnimationFrame(id);
      stop?.();
      target.style.removeProperty("clip-path");
      target.style.removeProperty("opacity");
    };
  }, [destination, audio, muted, finish]);
  return (
    <>
      <div ref={screen} className="portal-dim" aria-hidden="true" />
      <canvas aria-hidden="true" className="portal-canvas" ref={canvas} />
    </>
  );
}
