import * as React from "react"
import { cn } from "@/lib/cn"

export type BadgeTone = "neutral" | "primary" | "ok" | "warn" | "danger" | "info" | "brass"

const TONE_CLASS: Record<BadgeTone, string> = {
  neutral: "bg-surface-2 text-ink-soft",
  primary: "bg-primary-soft text-primary",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
  brass: "bg-brass-soft text-brass",
}

export interface BadgeProps extends React.ComponentProps<"span"> {
  tone?: BadgeTone
}

export function Badge({ tone = "neutral", className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] leading-4 font-semibold",
        TONE_CLASS[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  )
}
