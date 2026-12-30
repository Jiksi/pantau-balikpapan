"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { CameraHealthStatus } from "@/types/cctv";

interface StatusBadgeProps {
  status: CameraHealthStatus;
  compact?: boolean;
  className?: string;
}

const STATUS_CONFIG: Record<
  CameraHealthStatus,
  { label: string; shortLabel: string; dotClass: string; badgeClass: string }
> = {
  online: {
    label: "Live",
    shortLabel: "Live",
    dotClass: "bg-emerald-500 animate-pulse",
    badgeClass:
      "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  offline: {
    label: "Offline",
    shortLabel: "Offline",
    dotClass: "bg-rose-500",
    badgeClass:
      "border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300",
  },
  external: {
    label: "Portal Resmi",
    shortLabel: "Portal",
    dotClass: "bg-slate-400 dark:bg-slate-500",
    badgeClass:
      "border-slate-400/30 bg-slate-500/10 text-slate-700 dark:text-slate-300",
  },
  checking: {
    label: "Memeriksa...",
    shortLabel: "Cek...",
    dotClass: "bg-amber-500 animate-pulse",
    badgeClass:
      "border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
};

export function StatusBadge({
  status,
  compact = false,
  className,
}: StatusBadgeProps) {
  const cfg = STATUS_CONFIG[status];
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 font-medium",
        compact ? "px-1.5 py-0 text-[10px]" : "px-2 py-0.5 text-xs",
        cfg.badgeClass,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full shrink-0", cfg.dotClass)} />
      <span>{compact ? cfg.shortLabel : cfg.label}</span>
    </Badge>
  );
}
