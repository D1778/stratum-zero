import type { Language, Verdict } from "./common";
import { examples, hiddenInputs, type problems } from "./problems";
import { randomInt } from "node:crypto";
// Studio and community pages only check service availability. Load the VM on first execution.
async function createEngine() {
  const [{ default: variant }, { newQuickJSWASMModuleFromVariant }] = await Promise.all([
    import("@jitl/quickjs-singlefile-cjs-release-sync"),
    import("quickjs-emscripten-core"),
  ]);
  return newQuickJSWASMModuleFromVariant(variant);
}
let engine: ReturnType<typeof createEngine> | undefined;
type Task = (typeof problems)[number];
type Execution = { out: number[]; failure?: string; memory?: number; detail?: string };

async function local(code: string, tests: number[][]): Promise<Execution> {
  const wasm = await (engine ??= createEngine());
  const end = performance.now() + 600;
  const out: number[] = [];
  for (const a of tests) {
    const vm = wasm.newContext();
    try {
      vm.runtime.setMemoryLimit(8 * 1024 * 1024);
      vm.runtime.setMaxStackSize(256 * 1024);
      vm.runtime.setInterruptHandler(() => performance.now() >= end);
      // Fresh VM per case, no host callbacks, filesystem, network, or other test inputs.
      const result = vm.evalCode(
        '"use strict";\n' + code + "\n;solve(" + JSON.stringify(a) + ")",
        "submission.js",
        { type: "global" },
      );
      if (result.error) {
        result.error.dispose();
        return {
          out,
          failure: performance.now() >= end ? "Time limit exceeded" : "Execution error",
          detail: "Check syntax, memory use and the solve(a) function.",
        };
      }
      const value = result.value;
      try {
        if (vm.typeof(value) !== "number")
          return { out, failure: "Invalid output", detail: "Return an integer from solve(a)." };
        out.push(vm.getNumber(value));
      } finally {
        value.dispose();
      }
    } finally {
      vm.dispose();
    }
  }
  return { out };
}
export function remoteEnabled() {
  return !!process.env.JUDGE0_URL?.startsWith("https://") && !!process.env.JUDGE0_KEY;
}
async function remote(
  language: Exclude<Language, "javascript">,
  code: string,
  tests: number[][],
): Promise<Execution> {
  if (!remoteEnabled()) throw Error("disabled");
  const ids = { python: 71, java: 62, cpp: 54, c: 50, go: 60, typescript: 74 };
  const url = process.env.JUDGE0_URL!.replace(/\/$/, "") + "/submissions";
  const headers = {
    "Content-Type": "application/json",
    "X-Auth-Token": process.env.JUDGE0_KEY!,
  };
  const signal = AbortSignal.timeout(18000);
  const stdin =
    [tests.length, ...tests.map((a) => [a.length, ...a].join(" "))].join("\n") + "\n";
  const sent = await fetch(url + "?wait=false", {
    method: "POST",
    headers,
    signal,
    redirect: "error",
    body: JSON.stringify({
      source_code: code,
      language_id: ids[language],
      stdin,
      cpu_time_limit: 2,
      wall_time_limit: 5,
      memory_limit: 262144,
      enable_network: false,
      max_file_size: 64,
    }),
  });
  if (!sent.ok) throw Error("service");
  const { token } = await sent.json();
  if (typeof token !== "string" || !/^[\w-]+$/.test(token)) throw Error("service");
  for (let i = 0; i < 15; i++) {
    await new Promise((resolve) => setTimeout(resolve, 650));
    const res = await fetch(url + "/" + token + "?fields=status,stdout,memory,compile_output", {
      signal,
      headers,
      cache: "no-store",
      redirect: "error",
    });
    if (!res.ok) throw Error("service");
    const value = await res.json();
    if (value.status.id <= 2) continue;
    if (value.status.id !== 3)
      return {
        out: [],
        failure: value.status.description,
        detail: String(value.compile_output || "").slice(0, 400),
      };
    const values = String(value.stdout ?? "")
      .trim()
      .split(/\s+/);
    if (values.length !== tests.length || values.some((s) => !/^-?\d+$/.test(s)))
      return { out: [], failure: "Invalid output" };
    return { out: values.map(Number), memory: value.memory };
  }
  throw Error("service");
}
export async function judge(
  task: Task,
  code: string,
  lang: Language,
  submit: boolean,
  custom?: number[][],
): Promise<Verdict> {
  const visible = custom && !submit ? custom : examples;
  const tests = submit
    ? [
        ...examples,
        ...hiddenInputs,
        ...[8, 16, 40, 80].map((n) => Array.from({ length: n }, () => randomInt(-15, 16))),
      ]
    : visible;
  const start = performance.now();
  const { out, failure, detail, memory } =
    lang === "javascript" ? await local(code, tests) : await remote(lang, code, tests);
  const ms = Math.ceil(performance.now() - start);
  const results = tests.map((input, i) => ({
    input,
    expected: task.solve(input),
    actual: Number.isSafeInteger(out[i]) ? out[i] : null,
  }));
  const passed = results.filter((r) => r.expected === r.actual).length;
  return {
    verdict:
      failure ?? (passed === tests.length ? (submit ? "Accepted" : "Passed") : "Wrong answer"),
    passed,
    total: tests.length,
    ms,
    memory,
    detail,
    cases: results.slice(0, visible.length),
  };
}
