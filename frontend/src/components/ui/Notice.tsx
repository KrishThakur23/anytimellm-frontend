import { AlertCircle, CheckCircle2 } from "lucide-react";

/** The outcome of an action, next to where it happened. */
export default function Notice({ error, done }: { error?: string | null; done?: string | null }) {
  if (!error && !done) return null;
  const Icon = error ? AlertCircle : CheckCircle2;
  return (
    <p role={error ? "alert" : "status"} className={`flex items-start gap-2 text-sm ${error ? "text-red-700" : "text-emerald-700"}`}>
      <Icon className="w-4 h-4 shrink-0 mt-0.5" />
      {error ?? done}
    </p>
  );
}
