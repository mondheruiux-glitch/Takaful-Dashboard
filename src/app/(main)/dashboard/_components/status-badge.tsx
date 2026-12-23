import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type StatusTone = "success" | "info" | "warning" | "danger" | "neutral";

const TONE_BY_STATUS: Record<string, StatusTone> = {
  active: "success",
  approved: "success",
  paid: "success",
  collected: "success",
  reconciled: "success",
  completed: "success",
  resolved: "success",
  "on track": "success",
  submitted: "info",
  pending: "info",
  open: "info",
  "in progress": "info",
  "pending management review": "info",
  "under review": "warning",
  "awaiting information": "warning",
  retried: "warning",
  medium: "warning",
  high: "warning",
  review: "warning",
  "warning issued": "warning",
  "pre-action taken": "warning",
  "at risk": "warning",
  expiring: "warning",
  "under investigation": "warning",
  failed: "danger",
  rejected: "danger",
  critical: "danger",
  suspended: "danger",
  frozen: "danger",
  banned: "danger",
  breached: "danger",
  low: "neutral",
  closed: "neutral",
  dismissed: "neutral",
  cancelled: "neutral",
};

const TONE_CLASS: Record<StatusTone, string> = {
  success: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  info: "bg-blue-500/10 text-blue-800 dark:text-blue-300",
  warning: "bg-amber-500/10 text-amber-800 dark:text-amber-300",
  danger: "bg-rose-500/10 text-rose-800 dark:text-rose-300",
  neutral: "bg-muted text-muted-foreground",
};

export function statusTone(status: string): StatusTone {
  return TONE_BY_STATUS[status.trim().toLowerCase()] ?? "neutral";
}

/** Status pill. The label is always visible text; colour only reinforces it. */
export function StatusBadge({
  status,
  tone,
  className,
}: {
  readonly status: string;
  readonly tone?: StatusTone;
  readonly className?: string;
}) {
  return <Badge className={cn("rounded-md", TONE_CLASS[tone ?? statusTone(status)], className)}>{status}</Badge>;
}

/** Marks a simulated action (bank retry, notice, transfer) so nobody mistakes it for a real one. */
export function DemoBadge({ className }: { readonly className?: string }) {
  return (
    <Badge variant="outline" className={cn("rounded-md border-dashed font-normal text-muted-foreground", className)}>
      Recorded only
    </Badge>
  );
}
