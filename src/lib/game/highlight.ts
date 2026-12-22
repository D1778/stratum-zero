import "server-only";
import { createHighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import dark from "shiki/themes/github-dark.mjs";
import js from "shiki/langs/javascript.mjs";
import ts from "shiki/langs/typescript.mjs";
import python from "shiki/langs/python.mjs";
import sql from "shiki/langs/sql.mjs";
import java from "shiki/langs/java.mjs";
import c from "shiki/langs/c.mjs";
import type { Question } from "./question";
function create() {
  return createHighlighterCore({
    themes: [dark],
    langs: [js, ts, python, sql, java, c],
    engine: createJavaScriptRegexEngine(),
  });
}
let instance: ReturnType<typeof create> | undefined;
export async function highlight(code: NonNullable<Question["code"]>) {
  const shiki = await (instance ??= create());
  return shiki
    .codeToTokens(code.source, { lang: code.language, theme: "github-dark" })
    .tokens.map((line) => line.map(({ content, color }) => ({ content, color })));
}
