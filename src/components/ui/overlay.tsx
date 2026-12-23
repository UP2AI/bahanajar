import * as React from "react"
import { createPortal } from "react-dom"
import { CircleAlert } from "@/components/ui/icon"
import { cn } from "@/lib/cn"
import { Button } from "./button"

function getFocusable(panel: HTMLElement): HTMLElement[] {
  const selector =
    'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
  return Array.from(panel.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => el.getAttribute("aria-hidden") !== "true" && el.getClientRects().length > 0,
  )
}

/** Kunci scroll latar, tangani Escape, jebak fokus Tab, dan pulihkan fokus. */
function useModalBehavior<T extends HTMLElement>(
  onClose: () => void,
  panelRef: React.RefObject<T | null>,
  closeOnEsc = true,
) {
  const onCloseRef = React.useRef(onClose)
  const closeOnEscRef = React.useRef(closeOnEsc)

  React.useEffect(() => {
    onCloseRef.current = onClose
    closeOnEscRef.current = closeOnEsc
  })

  React.useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const panel = panelRef.current
    if (panel && !panel.contains(document.activeElement)) {
      panel.focus({ preventScroll: true })
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (closeOnEscRef.current) {
          event.preventDefault()
          event.stopPropagation()
          onCloseRef.current()
        }
        return
      }
      if (event.key !== "Tab" || !panel) return
      const items = getFocusable(panel)
      if (items.length === 0) {
        event.preventDefault()
        panel.focus({ preventScroll: true })
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (!panel.contains(active)) {
        event.preventDefault()
        ;(event.shiftKey ? last : first).focus()
      } else if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener("keydown", onKeyDown, true)
    return () => {
      document.removeEventListener("keydown", onKeyDown, true)
      document.body.style.overflow = previousOverflow
      if (previousFocus && document.contains(previousFocus)) {
        previousFocus.focus({ preventScroll: true })
      }
    }
  }, [panelRef])
}

interface ConfirmDialogProps {
  tone?: "danger" | "primary"
  icon: React.ReactNode
  title: string
  description: React.ReactNode
  confirmLabel: string
  busyLabel?: string
  busy?: boolean
  error?: string | null
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  tone = "danger",
  icon,
  title,
  description,
  confirmLabel,
  busyLabel,
  busy = false,
  error,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const panelRef = React.useRef<HTMLDivElement>(null)
  const titleId = React.useId()
  const descriptionId = React.useId()
  useModalBehavior(onCancel, panelRef, !busy)

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="animate-fade absolute inset-0 bg-black/60 backdrop-blur-[2px]"
        onClick={() => {
          if (!busy) onCancel()
        }}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        className="animate-pop relative z-10 w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-float outline-none"
      >
        <div className="flex items-start gap-4">
          <div
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-xl",
              tone === "danger" ? "bg-danger-soft text-danger" : "bg-primary-soft text-primary",
            )}
            aria-hidden="true"
          >
            {icon}
          </div>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-base leading-snug font-semibold text-ink">
              {title}
            </h2>
            <div id={descriptionId} className="mt-1.5 text-pretty text-sm leading-relaxed text-ink-soft">
              {description}
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-lg bg-danger-soft px-3 py-2.5 text-[13px] leading-relaxed text-danger"
          >
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words">{error}</span>
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" size="md" onClick={onCancel} disabled={busy} autoFocus>
            Batal
          </Button>
          <Button
            variant={tone === "danger" ? "danger" : "primary"}
            size="md"
            onClick={onConfirm}
            loading={busy}
          >
            {busy ? (busyLabel ?? "Memproses...") : confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
