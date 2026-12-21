import { describe, expect, it } from "vitest";
import { profileSelection, isAdmin } from "@/lib/auth/profile";
import { signUpSchema, signInSchema } from "@/lib/validation/auth";

const person = { id: "student", name: "Anya" };
describe("Profile creation and returning players", () => {
  it("creates a new player on Surface by default", () => {
    expect(profileSelection(person, undefined)).toEqual({
      initial: { userId: "student", displayName: "Anya", selectedLevel: 1 },
      change: null,
    });
  });
  it.each(["1", "2", "3"])("sets a new or existing player's level from %s", (value) => {
    const { initial, change } = profileSelection(person, value);
    expect(initial.selectedLevel).toBe(Number(value));
    expect(change).toEqual({ selectedLevel: Number(value) });
  });
  it.each([null, undefined, "", "7", "3x", "-1", 2])(
    "retains previous selection for %j",
    (value) => {
      expect(profileSelection(person, value).change).toBeNull();
    },
  );
});
describe("Admin access", () => {
  const account = { email: "admin@example.com", emailVerified: true };
  it("matches verified, comma-separated emails exactly", () => {
    expect(isAdmin(account, "a@example.com, ADMIN@example.com ")).toBe(true);
    expect(isAdmin(account, "otheradmin@example.com")).toBe(false);
  });
  it("denies unverified accounts and empty lists", () => {
    expect(isAdmin({ ...account, emailVerified: false }, account.email)).toBe(false);
    expect(isAdmin(account, undefined)).toBe(false);
  });
});
describe("Auth fields", () => {
  const data = { name: " Anya ", email: " a@example.com ", password: "  abcde " };
  it("trims email and display name and preserves the password", () => {
    expect(signUpSchema.parse(data)).toEqual({
      name: "Anya",
      email: "a@example.com",
      password: data.password,
    });
  });
  it.each([
    { password: "short" },
    { name: "    " },
    { email: "invalid" },
    { password: "x".repeat(129) },
  ])("rejects %j", (overrides) => {
    expect(signUpSchema.safeParse({ ...data, ...overrides }).success).toBe(false);
  });
  it("requires only email and password at sign-in", () => {
    expect(signInSchema.safeParse({ email: data.email, password: data.password }).success).toBe(
      true,
    );
  });
});
