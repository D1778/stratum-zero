import { CircleCheck, CircleAlert } from "lucide-react";
import type { ReactNode } from "react";

export function Toast({
  children,
  tone = "success",
}: {
  children: ReactNode;
  tone?: "success" | "error";
}) {
  const Icon = tone === "success" ? CircleCheck : CircleAlert;
  return (
    <div role="status" aria-live="polite" className="toast">
      <Icon
        aria-hidden="true"
        size={18}
        className={tone === "success" ? "text-success" : "text-danger"}
      />
      {children}
    </div>
  );
}
