import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowLeft, Heart, Timer, Zap } from "lucide-react";
import { Card } from "@/components/ui/card";
import { availableProviders } from "@/lib/auth/providers";
import { LEVEL_COOKIE, readLevel } from "@/lib/game/levels";
import { AuthForm } from "./auth-form";

export type AuthPageProps = { searchParams: Promise<{ error?: string }> };
export async function AuthScreen({
  mode,
  searchParams,
}: AuthPageProps & { mode: "sign-in" | "sign-up" }) {
  const level = readLevel((await cookies()).get(LEVEL_COOKIE)?.value);
  const create = mode === "sign-up";
  const { error } = await searchParams;

  return (
    <main className="access">
      <Card className="access-panel" data-level={level?.id ?? 1}>
        <div className="access-scene">
          <div className="art" aria-hidden="true">
            <span />
          </div>
          <Link className="access-back" href="/">
            <ArrowLeft size={17} aria-hidden="true" />
            Back to levels
          </Link>
          <div className="scene-caption">
            {level ? (
              <>
                <p className="stratum-label">
                  Stratum {level.numeral}
                  <span className="compact-name"> · {level.name}</span> · {level.difficulty}
                </p>
                <h2>{level.name}</h2>
                <div className="scene-facts">
                  <span>
                    <Zap />
                    {level.basePoints} base pts
                  </span>
                  <span>
                    <Timer />
                    {level.timeMultiplier}× time
                  </span>
                  <span>
                    <Heart />3 lives
                  </span>
                </div>
              </>
            ) : (
              <>
                <p className="stratum-label">Stratum Zero</p>
                <h2>
                  Descend. Decode.
                  <br />
                  Demonstrate.
                </h2>
              </>
            )}
          </div>
        </div>
        <section className="access-content" aria-labelledby="access-title">
          <h1 id="access-title">{create ? "Sign up" : "Sign in"}</h1>
          <p className="access-intro">
            {create
              ? "Create an account to save your progress."
              : "Welcome back. Pick up where you left off."}
          </p>
          <AuthForm mode={mode} providers={availableProviders()} providerError={!!error} />
          <p className="access-switch">
            {create ? "Already have an account?" : "New to Stratum Zero?"}{" "}
            <Link href={create ? "/sign-in" : "/sign-up"}>
              {create ? "Sign in" : "Sign up"}
            </Link>
          </p>
        </section>
      </Card>
    </main>
  );
}
