import type { ReactNode } from "react";
import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-white/60 px-6 py-14 text-center", className)}>
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </span>
      <h3 className="text-lg font-semibold text-ink-950">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-ink-600">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
