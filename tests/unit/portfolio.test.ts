import { it, expect } from "vitest";
import { initial, portfolio, handle } from "../../src/lib/portfolio";
it("starts private without activity and drops unrelated account fields", () => {
  const draft = initial("Sam");
  expect(portfolio.parse({ ...draft, email: "hidden", token: "hidden" })).toEqual(draft);
  expect(draft.activity).toBe(false);
  expect(handle.safeParse(draft.handle).success).toBe(false);
});
it("rejects ambiguous public addresses", () => {
  for (const x of ["a", "../test", "Ada", "-sam", "sam/1", "x".repeat(31)])
    expect(handle.safeParse(x).success).toBe(false);
  expect(handle.parse("sam-123")).toBe("sam-123");
});
it("restricts external URLs and project limits", () => {
  const project = {
    title: "Project",
    description: "",
    repo: "https://github.com/example/test",
    demo: "",
  };
  const draft = initial("Sam");
  expect(portfolio.safeParse({ ...draft, projects: [project] }).success).toBe(true);
  for (const demo of [
    "javascript:alert(1)",
    "http://unsafe.test",
    "https://user:pass@example.org",
    "//example.org",
  ])
    expect(portfolio.safeParse({ ...draft, projects: [{ ...project, demo }] }).success).toBe(
      false,
    );
  expect(portfolio.safeParse({ ...draft, projects: Array(9).fill(project) }).success).toBe(
    false,
  );
});
