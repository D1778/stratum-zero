"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, GitBranch, LockKeyhole, Mail, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";
import { signInSchema, signUpSchema } from "@/lib/validation/auth";

type Provider = "google" | "github";
type Credentials = { name: string; email: string; password: string };
type Errors = Partial<Record<keyof Credentials | "form", string>>;
const fields = [
  { key: "name", label: "Display name", icon: UserRound, placeholder: "Your name" },
  { key: "email", label: "Email", icon: Mail, placeholder: "you@example.com" },
  {
    key: "password",
    label: "Password",
    icon: LockKeyhole,
    placeholder: "At least 8 characters",
  },
] as const;

function authError(code: string | undefined, status: number): Errors {
  if (status === 429) return { form: "Too many attempts. Wait a minute and try again." };
  switch (code) {
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
    case "USER_ALREADY_EXISTS":
      return { email: "An account already exists. Try signing in." };
    case "INVALID_EMAIL":
      return { email: "Enter a valid email address." };
    case "INVALID_EMAIL_OR_PASSWORD":
      return { form: "Email or password is incorrect. Please try again." };
    default:
      return { form: "Could not complete sign-in. Check your details and try again." };
  }
}

export function AuthForm({
  mode,
  providers,
  providerError,
}: {
  mode: "sign-in" | "sign-up";
  providers: Record<Provider, boolean>;
  providerError: boolean;
}) {
  const create = mode === "sign-up";
  const [errors, setErrors] = useState<Errors>(
    providerError ? { form: "Social sign-in was cancelled or failed. Please try again." } : {},
  );
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState<Provider | "email" | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const result = (create ? signUpSchema : signInSchema).safeParse(data);
    if (!result.success) {
      const next: Errors = {};
      for (const issue of result.error.issues)
        next[issue.path[0] as keyof Credentials] ??= issue.message;
      setErrors(next);
      form
        .querySelector<HTMLInputElement>(
          '[name="' + fields.find((field) => next[field.key])?.key + '"]',
        )
        ?.focus();
      return;
    }
    setErrors({});
    setBusy("email");
    const { email, password } = result.data;
    try {
      const { error } = create
        ? await authClient.signUp.email({ name: String(data.name).trim(), email, password })
        : await authClient.signIn.email({ email, password });
      if (!error) {
        window.location.replace("/play");
        return;
      }
      setErrors(authError(error.code, error.status));
    } catch {
      setErrors({ form: "Unable to connect. Check your connection and try again." });
    }
    setBusy(null);
  }

  async function social(provider: Provider) {
    if (busy) return;
    setErrors({});
    setBusy(provider);
    try {
      const { error } = await authClient.signIn.social({
        provider,
        callbackURL: "/play",
        errorCallbackURL: "/" + mode + "?error=oauth",
      });
      if (!error) return;
    } catch {}
    setBusy(null);
    setErrors({ form: "Could not open social sign-in. Please try again or use email." });
  }

  return (
    <>
      {(providers.github || providers.google) && (
        <>
          <div className="access-social">
            {(["github", "google"] as const).map((provider) => {
              const label = provider === "github" ? "GitHub" : "Google";
              return (
                providers[provider] && (
                  <Button
                    key={provider}
                    disabled={!!busy}
                    aria-label={"Continue with " + label}
                    onClick={() => social(provider)}
                  >
                    {provider === "github" ? (
                      <GitBranch size={18} aria-hidden="true" />
                    ) : (
                      <span className="google-mark" aria-hidden="true">
                        G
                      </span>
                    )}
                    {busy === provider ? "Opening…" : label}
                  </Button>
                )
              );
            })}
          </div>
          <div className="form-divider">or continue with email</div>
        </>
      )}
      <form className="auth-form" noValidate onSubmit={submit} aria-busy={!!busy}>
        {fields.map(({ key, label, placeholder, icon: Icon }) => {
          if (!create && key === "name") return null;
          const password = key === "password";
          return (
            <div key={key}>
              <label htmlFor={key}>{label}</label>
              <div className="input-shell">
                <Icon size={17} aria-hidden="true" />
                <input
                  id={key}
                  name={key}
                  required
                  type={password && !show ? "password" : key === "email" ? "email" : "text"}
                  autoComplete={password ? (create ? "new-password" : "current-password") : key}
                  placeholder={password && !create ? "Enter your password" : placeholder}
                  aria-invalid={!!errors[key]}
                  aria-describedby={errors[key] ? key + "-error" : undefined}
                  onChange={() => {
                    if (errors[key] || errors.form)
                      setErrors({ ...errors, [key]: undefined, form: undefined });
                  }}
                />
                {password && (
                  <button
                    type="button"
                    aria-label={show ? "Hide password" : "Show password"}
                    onClick={() => setShow(!show)}
                  >
                    {show ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                )}
              </div>
              {errors[key] && (
                <p id={key + "-error"} className="form-error" role="alert">
                  {errors[key]}
                </p>
              )}
            </div>
          );
        })}
        {errors.form && (
          <p role="alert" className="form-error">
            {errors.form}
          </p>
        )}
        <Button className="primary" type="submit" disabled={!!busy}>
          {busy === "email"
            ? create
              ? "Creating account…"
              : "Signing in…"
            : create
              ? "Create account"
              : "Sign in"}
          <ArrowRight size={17} aria-hidden="true" />
        </Button>
      </form>
    </>
  );
}
