import type { RunStatus } from "@/lib/marketing/types";
import { cn } from "@/lib/cn";

const MAP: Record<RunStatus, { label: string; cls: string }> = {
  Generating: {
    label: "Working…",
    cls: "bg-ash-100 text-muted-foreground ring-ash-200",
  },
  "Needs Review": {
    label: "Needs review",
    cls: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30",
  },
  "Partially Approved": {
    label: "In progress",
    cls: "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/30",
  },
  Ready: {
    label: "Ready",
    cls: "bg-green-50 text-green-700 ring-green-200 dark:bg-green-500/10 dark:text-green-300 dark:ring-green-500/30",
  },
  Posted: {
    label: "Posted",
    cls: "bg-primary/10 text-primary ring-primary/20",
  },
  Failed: {
    label: "Didn't finish",
    cls: "bg-red-50 text-red-700 ring-red-200 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/30",
  },
};

export function RunStatusPill({ status }: { status: RunStatus }) {
  const s = MAP[status] || MAP["Needs Review"];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 rounded-chip px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        s.cls,
      )}
    >
      {s.label}
    </span>
  );
}
