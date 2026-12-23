import * as React from "react"
import { cn } from "@/lib/cn"

export const PANEL_CLASS = "rounded-2xl border border-line bg-surface shadow-card"

interface PageHeaderProps {
  title: string
  description?: string
  actions?: React.ReactNode
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-[1.85rem] leading-[1.15] font-semibold tracking-[-0.01em] text-ink sm:text-[2.1rem]">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-[64ch] text-pretty text-sm leading-relaxed text-muted">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

type ProgressTone = "auto" | "ok" | "warn" | "muted" | "primary" | "danger"

const PROGRESS_FILL: Record<Exclude<ProgressTone, "auto">, string> = {
  ok: "bg-ok",
  warn: "bg-brass-bright",
  muted: "bg-line-strong",
  primary: "bg-primary",
  danger: "bg-danger",
}

interface ProgressBarProps {
  value: number
  tone?: ProgressTone
  className?: string
  label?: string
}

export function ProgressBar({ value, tone = "auto", className, label }: ProgressBarProps) {
  const safe = Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0
  const resolved: Exclude<ProgressTone, "auto"> =
    tone !== "auto" ? tone : safe >= 100 ? "ok" : safe >= 50 ? "warn" : "muted"
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(safe)}
      aria-label={label ?? "Persentase penyelesaian"}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-line/70", className)}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-500", PROGRESS_FILL[resolved])}
        style={{ width: `${safe}%` }}
      />
    </div>
  )
}

interface EmptyStateProps {
  icon: React.ReactNode
  title: string
  description?: string
  action?: React.ReactNode
  compact?: boolean
}

export function EmptyState({ icon, title, description, action, compact }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "px-4 py-8" : "px-4 py-14",
      )}
    >
      <div className="mb-4 flex size-12 items-center justify-center rounded-2xl border border-line bg-surface-2 text-muted">
        {icon}
      </div>
      <p className="text-sm font-semibold text-ink">{title}</p>
      {description && (
        <p className="mt-1 max-w-[46ch] text-pretty text-[13px] leading-relaxed text-muted">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function InlineAlert({
  tone = "danger",
  children,
  action,
  className,
}: {
  tone?: "danger" | "warn" | "info"
  children: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  const toneClass =
    tone === "danger"
      ? "bg-danger-soft text-danger"
      : tone === "warn"
        ? "bg-warn-soft text-warn"
        : "bg-info-soft text-info"
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col gap-3 rounded-xl px-4 py-3 text-[13px] leading-relaxed sm:flex-row sm:items-center sm:justify-between",
        toneClass,
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <span className="mt-0.5 shrink-0">{children}</span>
      </div>
      {action && <div className="flex shrink-0 flex-wrap gap-2">{action}</div>}
    </div>
  )
}
