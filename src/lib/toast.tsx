import * as React from "react"
import { createPortal } from "react-dom"
import { CircleAlert, CircleCheck, Info, X } from "@/components/ui/icon"
import { cn } from "@/lib/cn"

type ToastKind = "success" | "error" | "info"

interface ToastItem {
  id: number
  kind: ToastKind
  title: string
  description?: string
}

interface ToastApi {
  success: (title: string, description?: string) => void
  error: (title: string, description?: string) => void
  info: (title: string, description?: string) => void
}

const ToastContext = React.createContext<ToastApi | null>(null)

const TOAST_STYLE: Record<ToastKind, { icon: React.ReactNode; accent: string }> = {
  success: {
    icon: <CircleCheck className="size-5" aria-hidden="true" />,
    accent: "text-ok",
  },
  error: {
    icon: <CircleAlert className="size-5" aria-hidden="true" />,
    accent: "text-danger",
  },
  info: {
    icon: <Info className="size-5" aria-hidden="true" />,
    accent: "text-info",
  },
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([])
  const counter = React.useRef(0)
  const timers = React.useRef(new Map<number, number>())

  const dismiss = React.useCallback((id: number) => {
    const timer = timers.current.get(id)
    if (timer !== undefined) {
      window.clearTimeout(timer)
      timers.current.delete(id)
    }
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }, [])

  const push = React.useCallback(
    (kind: ToastKind, title: string, description?: string) => {
      counter.current += 1
      const id = counter.current
      setToasts((prev) => [...prev.slice(-3), { id, kind, title, description }])
      const timer = window.setTimeout(() => dismiss(id), kind === "error" ? 7000 : 4500)
      timers.current.set(id, timer)
    },
    [dismiss],
  )

  React.useEffect(() => {
    const map = timers.current
    return () => {
      for (const timer of map.values()) window.clearTimeout(timer)
      map.clear()
    }
  }, [])

  const api = React.useMemo<ToastApi>(
    () => ({
      success: (title, description) => push("success", title, description),
      error: (title, description) => push("error", title, description),
      info: (title, description) => push("info", title, description),
    }),
    [push],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      {createPortal(
        <div
          className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 p-4 sm:items-end sm:p-6"
          aria-live="polite"
        >
          {toasts.map((toast) => {
            const style = TOAST_STYLE[toast.kind]
            return (
              <div
                key={toast.id}
                role={toast.kind === "error" ? "alert" : "status"}
                className="animate-toast pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-line bg-surface p-4 shadow-float"
              >
                <span className={cn("mt-0.5 shrink-0", style.accent)}>{style.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">{toast.title}</p>
                  {toast.description && (
                    <p className="mt-0.5 text-pretty text-[13px] leading-relaxed text-muted">
                      {toast.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  className="-m-1 shrink-0 rounded-md p-1 text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  aria-label="Tutup notifikasi"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            )
          })}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  )
}

export function useToast(): ToastApi {
  const ctx = React.useContext(ToastContext)
  if (!ctx) throw new Error("useToast harus dipakai di dalam ToastProvider")
  return ctx
}
