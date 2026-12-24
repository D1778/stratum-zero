"use client";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";

export function SignOut() {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  async function leave() {
    setState("busy");
    try {
      const { error } = await authClient.signOut();
      if (!error) {
        window.location.replace("/sign-in");
        return;
      }
    } catch {}
    setState("failed");
  }
  return (
    <>
      <Button className="logout" disabled={state === "busy"} onClick={leave}>
        <LogOut size={16} aria-hidden="true" />
        {state === "busy" ? "Signing out…" : "Sign out"}
      </Button>
      {state === "failed" && (
        <p role="alert" className="form-error">
          Could not sign out. Please try again.
        </p>
      )}
    </>
  );
}
