import * as React from "react"
import { api, ApiError, friendlyMessage, type ApiConfig } from "@/lib/api"
import { hydrateChecklist } from "@/lib/checklist"
import type { Checklist, ChecklistPayload } from "@/lib/types"
import type { Session } from "./records-store"

interface ChecklistContextValue {
  checklists: Checklist[]
  loading: boolean
  error: string | null
  lastSync: number
  refreshChecklists: () => Promise<boolean>
  createChecklist: (payload: ChecklistPayload) => Promise<Checklist>
  updateChecklist: (id: string, payload: ChecklistPayload) => Promise<Checklist>
  removeChecklist: (id: string) => Promise<void>
}

const ChecklistContext = React.createContext<ChecklistContextValue | null>(null)

interface ChecklistProviderProps {
  session: Session
  children: React.ReactNode
}

export function ChecklistProvider({ session, children }: ChecklistProviderProps) {
  const config = React.useMemo<ApiConfig>(
    () => ({ url: session.url, key: session.key }),
    [session.url, session.key],
  )

  const [checklists, setChecklists] = React.useState<Checklist[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [lastSync, setLastSync] = React.useState<number>(() => Date.now())

  const mountedRef = React.useRef(true)

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  // Muat daftar checklist sekali saat pertama kali terhubung.
  React.useEffect(() => {
    let cancelled = false
    api
      .readChecklists(config)
      .then((rows) => {
        if (cancelled) return
        setChecklists(rows.map(hydrateChecklist))
        setError(null)
        setLastSync(Date.now())
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setError(friendlyMessage(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [config])

  const refreshChecklists = React.useCallback(async (): Promise<boolean> => {
    setLoading(true)
    try {
      const rows = await api.readChecklists(config)
      if (!mountedRef.current) return false
      setChecklists(rows.map(hydrateChecklist))
      setError(null)
      setLastSync(Date.now())
      return true
    } catch (err) {
      if (mountedRef.current) setError(friendlyMessage(err))
      return false
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  }, [config])

  const createChecklist = React.useCallback(
    async (payload: ChecklistPayload): Promise<Checklist> => {
      if (!mountedRef.current) {
        throw new ApiError("Sesi berakhir sebelum checklist tersimpan. Masuk kembali lalu coba lagi.", "server")
      }
      const created = hydrateChecklist(await api.createChecklist(config, payload))
      if (mountedRef.current) {
        setChecklists((prev) => [created, ...prev.filter((item) => item.ID !== created.ID)])
        setLastSync(Date.now())
      }
      return created
    },
    [config],
  )

  const updateChecklist = React.useCallback(
    async (id: string, payload: ChecklistPayload): Promise<Checklist> => {
      if (!mountedRef.current) {
        throw new ApiError("Sesi berakhir sebelum checklist tersimpan. Masuk kembali lalu coba lagi.", "server")
      }
      const updated = hydrateChecklist(await api.updateChecklist(config, id, payload))
      if (mountedRef.current) {
        setChecklists((prev) => prev.map((item) => (item.ID === id ? updated : item)))
        setLastSync(Date.now())
      }
      return updated
    },
    [config],
  )

  const removeChecklist = React.useCallback(
    async (id: string): Promise<void> => {
      if (!mountedRef.current) {
        throw new ApiError("Sesi berakhir sebelum checklist dihapus. Masuk kembali lalu coba lagi.", "server")
      }
      await api.removeChecklist(config, id)
      if (!mountedRef.current) return
      setChecklists((prev) => prev.filter((item) => item.ID !== id))
      setLastSync(Date.now())
    },
    [config],
  )

  const value = React.useMemo<ChecklistContextValue>(
    () => ({
      checklists,
      loading,
      error,
      lastSync,
      refreshChecklists,
      createChecklist,
      updateChecklist,
      removeChecklist,
    }),
    [
      checklists,
      loading,
      error,
      lastSync,
      refreshChecklists,
      createChecklist,
      updateChecklist,
      removeChecklist,
    ],
  )

  return <ChecklistContext.Provider value={value}>{children}</ChecklistContext.Provider>
}

export function useChecklists(): ChecklistContextValue {
  const ctx = React.useContext(ChecklistContext)
  if (!ctx) throw new Error("useChecklists harus dipakai di dalam ChecklistProvider")
  return ctx
}
