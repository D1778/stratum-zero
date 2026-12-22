"use client";
import CodeMirror from "@uiw/react-codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { java } from "@codemirror/lang-java";
import { cpp } from "@codemirror/lang-cpp";
import { go } from "@codemirror/lang-go";
import { python } from "@codemirror/lang-python";
import { sql } from "@codemirror/lang-sql";
import type { Language } from "@/lib/studio/common";
const modes = {
  javascript: javascript(),
  typescript: javascript({ typescript: true }),
  java: java(),
  cpp: cpp(),
  c: cpp(),
  python: python(),
  go: go(),
  sql: sql(),
};
export default function Editor({
  lang,
  value,
  change,
}: {
  lang: Language | "sql";
  value: string;
  change: (s: string) => void;
}) {
  return (
    <CodeMirror
      theme="dark"
      height={lang === "sql" ? "180px" : "310px"}
      value={value}
      onChange={change}
      extensions={[modes[lang]]}
      indentWithTab={false}
      aria-label="Source code"
    />
  );
}
