import { Loader2, AlertTriangle } from "lucide-react";

export function PageLoading({ label = "Loading..." }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-ink-muted gap-3">
      <Loader2 className="w-6 h-6 animate-spin text-primary" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function PageError({ message = "Something went wrong.", children }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 px-4 text-center gap-3">
      <AlertTriangle className="w-8 h-8 text-amber-500" />
      <p className="text-ink font-medium max-w-sm">{message}</p>
      {children}
    </div>
  );
}
