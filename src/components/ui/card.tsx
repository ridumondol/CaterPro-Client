import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-ink-100 bg-white shadow-[0_12px_36px_-24px_rgba(41,28,15,0.35)]",
        className
      )}
      {...props}
    />
  );
}
