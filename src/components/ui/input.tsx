import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  invalid?: boolean;
};

export function Input({ className, invalid, ...props }: InputProps) {
  return (
    <input
      className={cn(
        "h-11 w-full rounded-xl border border-ink-200 bg-white px-4 text-sm text-ink-950 shadow-sm outline-none transition placeholder:text-ink-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:cursor-not-allowed disabled:bg-ink-50",
        invalid && "border-red-400 focus:border-red-500 focus:ring-red-100",
        className
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}
