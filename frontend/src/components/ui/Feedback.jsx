import { AlertCircle, Inbox, LoaderCircle, RotateCcw } from "lucide-react";
import Button from "./Button";

export function LoadingState({ label = "Loading content…", compact = false }) {
  return (
    <div
      className={`flex items-center justify-center gap-3 text-sm font-medium text-muted ${compact ? "py-8" : "min-h-56 py-16"}`}
      role="status"
      aria-live="polite"
    >
      <LoaderCircle className="h-5 w-5 animate-spin text-teal-500" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title = "Nothing here yet",
  description,
  action,
  className = "",
}) {
  return (
    <div className={`surface-card flex flex-col items-center px-6 py-12 text-center ${className}`}>
      <div className="mb-4 rounded-2xl bg-navy-50 p-4 text-navy-600">
        <Icon className="h-7 w-7" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-bold text-navy-800">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm leading-6 text-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry, title = "We couldn’t load this content" }) {
  return (
    <div className="rounded-2xl border border-red-100 bg-red-50 px-6 py-8 text-center" role="alert">
      <AlertCircle className="mx-auto h-7 w-7 text-red-600" aria-hidden="true" />
      <h3 className="mt-3 font-bold text-red-900">{title}</h3>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-red-700">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-5" onClick={onRetry}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Try again
        </Button>
      )}
    </div>
  );
}

export function InlineError({ message }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700" role="alert">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}
