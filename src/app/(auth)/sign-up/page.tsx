import { ArrowLeft } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { LEVEL_COOKIE, readLevel } from "@/lib/game/levels";

export const metadata = { title: "Sign up" };

export default async function SignUp() {
  const level = readLevel((await cookies()).get(LEVEL_COOKIE)?.value);
  return (
    <main className="signup">
      <Card className="signup-card" data-level={level?.id}>
        {level && (
          <div className="art" aria-hidden="true">
            <span />
          </div>
        )}
        <div className="signup-content">
          {level && (
            <p className="stratum-label">
              Stratum {level.numeral} · {level.name} · {level.difficulty}
            </p>
          )}
          <h1>Sign up</h1>
          <p className="text-muted">
            {level && "Your level is saved on this device. "}Account creation is coming soon.
          </p>
          <Link className="button primary" href="/">
            <ArrowLeft size={18} aria-hidden="true" />
            Back to levels
          </Link>
        </div>
      </Card>
    </main>
  );
}
