import Link from "next/link";
import { ChefHat } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandProps {
  inverse?: boolean;
  compact?: boolean;
  className?: string;
}

export function Brand({ inverse = false, compact = false, className }: BrandProps) {
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2.5 rounded-lg", className)} aria-label="CaterPro home">
      <span
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm",
          inverse ? "bg-white/15 ring-1 ring-white/25" : "bg-brand-600"
        )}
      >
        <ChefHat className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="flex flex-col leading-none">
        <span className={cn("text-lg font-bold tracking-tight", inverse ? "text-white" : "text-ink-950")}>
          Cater<span className={inverse ? "text-brand-200" : "text-brand-600"}>Pro</span>
        </span>
        {!compact ? (
          <span className={cn("mt-1 text-[10px] font-medium uppercase tracking-[0.18em]", inverse ? "text-white/65" : "text-ink-500")}>
            Catering made simple
          </span>
        ) : null}
      </span>
    </Link>
  );
}
