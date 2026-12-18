import { Spinner } from "@/components/ui/spinner";

export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center">
        <Spinner label="Loading CaterPro" className="text-brand-700" />
        <p className="mt-4 text-sm text-ink-500">Preparing your CaterPro experience...</p>
      </div>
    </div>
  );
}
