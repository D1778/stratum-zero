"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
export function Controls({ links }: { links: { url: string; title: string }[] }) {
  const dialog = useRef<HTMLDialogElement>(null),
    [query, search] = useState(""),
    [theme, choose] = useState("Aurora"),
    [sound, enable] = useState(false),
    [focus, hide] = useState(false);
  const options = links.filter((l) => l.title.toLowerCase().includes(query.toLowerCase()));
  useEffect(() => {
    const shell = dialog.current?.closest("main");
    if (shell) shell.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    const shell = dialog.current?.closest("main");
    if (shell) shell.dataset.focus = String(focus);
  }, [focus]);
  useEffect(() => {
    try {
      const value = localStorage.getItem("sz-theme");
      if (value) queueMicrotask(() => choose(value));
    } catch {}
    function keys(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        search("");
        dialog.current?.showModal();
        dialog.current?.querySelector("input")?.focus();
      }
      if (e.key === "Escape") hide(false);
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, []);
  useEffect(() => {
    if (!sound) return;
    const audio = new AudioContext(),
      gain = audio.createGain();
    gain.gain.value = 0.025;
    gain.connect(audio.destination);
    const buffer = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate);
    const samples = buffer.getChannelData(0);
    let v = 0;
    for (let i = 0; i < samples.length; i++) {
      v = v * 0.97 + (Math.random() - 0.5) * 0.18;
      samples[i] = v;
    }
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain);
    source.start();
    function click(e: MouseEvent) {
      if (!(e.target as HTMLElement)?.closest("button,a")) return;
      const osc = audio.createOscillator();
      osc.frequency.value = 570;
      osc.connect(gain);
      osc.start();
      osc.stop(audio.currentTime + 0.035);
    }
    function visibility() {
      if (document.hidden) void audio.suspend();
      else void audio.resume();
    }
    document.addEventListener("click", click);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("click", click);
      document.removeEventListener("visibilitychange", visibility);
      void audio.close();
    };
  }, [sound]);
  return (
    <div className="v3-tools">
      <button
        onClick={() => {
          search("");
          dialog.current?.showModal();
          dialog.current?.querySelector("input")?.focus();
        }}
      >
        Jump to · Ctrl K
      </button>
      <button aria-pressed={focus} onClick={() => hide(!focus)}>
        {focus ? "Exit focus" : "Focus"}
      </button>
      <select
        aria-label="Studio theme"
        value={theme}
        onChange={(e) => {
          choose(e.target.value);
          try {
            localStorage.setItem("sz-theme", e.target.value);
          } catch {}
        }}
      >
        {["Aurora", "Amethyst", "Ember"].map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
      <button aria-pressed={sound} onClick={() => enable(!sound)}>
        Ambience {sound ? "on" : "off"}
      </button>
      <a href="/practice.html">Offline practice</a>
      <dialog ref={dialog} className="v3-menu" aria-label="Jump to Studio page">
        <div className="sz-row">
          <input
            placeholder="Search Studio"
            value={query}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") dialog.current?.querySelector("a")?.click();
            }}
          />
          <button onClick={() => dialog.current?.close()}>Close</button>
        </div>
        {options.map((o) => (
          <Link
            key={o.url}
            prefetch={false}
            href={o.url}
            onClick={() => dialog.current?.close()}
          >
            {o.title}
          </Link>
        ))}
        {!options.length && <p>No matching pages.</p>}
      </dialog>
    </div>
  );
}
