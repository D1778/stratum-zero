import type { ComponentProps } from "react";

export function Chip({ className = "", ...props }: ComponentProps<"span">) {
  return <span className={`chip ${className}`} {...props} />;
}
