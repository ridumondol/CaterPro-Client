import { Spinner } from "@/components/ui/spinner";

export default function DashboardLoading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-ink-50">
      <Spinner label="Preparing your workspace" className="text-brand-700" />
    </div>
  );
}
