"use client";
import CodeMirror from "@uiw/react-codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { useEffect, useLayoutEffect, useRef, useState, useCallback } from "react";
import type { Language } from "@/lib/studio/common";

type Mode = Language | "sql";
type Extensions = ReturnType<typeof javascript>[];
const defaults = { javascript: [javascript()], typescript: [javascript({ typescript: true })] };
const empty: Extensions = [];
const cpp = () => import("@codemirror/lang-cpp").then((m) => [m.cpp()]);
const loaders = {
  cpp,
  c: cpp,
  java: () => import("@codemirror/lang-java").then((m) => [m.java()]),
  go: () => import("@codemirror/lang-go").then((m) => [m.go()]),
  python: () => import("@codemirror/lang-python").then((m) => [m.python()]),
  sql: () => import("@codemirror/lang-sql").then((m) => [m.sql()]),
};

export default function Editor({
  lang,
  value,
  change,
}: {
  lang: Mode;
  value: string;
  change: (s: string) => void;
}) {
  const [loaded, setLoaded] = useState<{ lang: Mode; extensions: Extensions }>();
  useEffect(() => {
    if (lang === "javascript" || lang === "typescript") return;
    let active = true;
    // Keep the editor usable as plain text if the syntax chunk cannot load.
    loaders[lang]()
      .then((extensions) => {
        if (active) setLoaded({ lang, extensions });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [lang]);
  const extensions =
    lang === "javascript" || lang === "typescript"
      ? defaults[lang]
      : loaded?.lang === lang
        ? loaded.extensions
        : empty;
  // Avoid reconfiguring the editor on every keystroke.
  const onEdit = useRef(change);
  useLayoutEffect(() => {
    onEdit.current = change;
  }, [change]);
  const handleChange = useCallback((text: string) => onEdit.current(text), []);
  return (
    <CodeMirror
      theme="dark"
      height={lang === "sql" ? "180px" : "310px"}
      value={value}
      onChange={handleChange}
      extensions={extensions}
      indentWithTab={false}
      aria-label="Source code"
    />
  );
}
