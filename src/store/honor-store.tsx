import * as React from "react"
import { api, ApiError, friendlyMessage, type ApiConfig } from "@/lib/api"
import {
  DEFAULT_HONOR_REFERENCE,
  hydrateHonor,
  hydrateHonorReference,
  normalizeHonorPayload,
  normalizeHonorReference,
} from "@/lib/honor"
import type { Honor, HonorPayload, HonorReference } from "@/lib/types"
import type { Session } from "./records-store"

interface HonorContextValue {
  honors: Honor[]
  loading: boolean
  error: string | null
  lastSync: number
  refreshHonors: () => Promise<boolean>
  createHonor: (payload: HonorPayload) => Promise<Honor>
  updateHonor: (id: string, payload: HonorPayload) => Promise<Honor>
  removeHonor: (id: string) => Promise<void>
  reference: HonorReference
  referenceLoading: boolean
  referenceLoaded: boolean
  referenceSaving: boolean
  referenceError: string | null
  refreshReference: () => Promise<boolean>
  saveReference: (reference: HonorReference) => Promise<HonorReference>
}

const HonorContext = React.createContext<HonorContextValue | null>(null)

interface HonorProviderProps {
  session: Session
  children: React.ReactNode
}

/**
 * Data Daftar honor (sheet "Honor") dan referensi honor (sheet "Referensi"):
 * tarif bawaan per peran serta nama/NIP pejabat penanda tangan.
 */
export function HonorProvider({ session, children }: HonorProviderProps) {
  const config = React.useMemo<ApiConfig>(
    () => ({ url: session.url, key: session.key }),
    [session.url, session.key],
  )

  const [honors, setHonors] = React.useState<Honor[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [lastSync, setLastSync] = React.useState<number>(() => Date.now())

  const [reference, setReference] = React.useState<HonorReference>(DEFAULT_HONOR_REFERENCE)
  const [referenceLoading, setReferenceLoading] = React.useState(true)
  const [referenceLoaded, setReferenceLoaded] = React.useState(false)
  const [referenceSaving, setReferenceSaving] = React.useState(false)
  const [referenceError, setReferenceError] = React.useState<string | null>(null)

  const mountedRef = React.useRef(true)
  const referenceRef = React.useRef(reference)
  referenceRef.current = reference

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  // Muat daftar honor sekali saat pertama kali terhubung.
  const refreshHonors = React.useCallback(async (): Promise<boolean> => {
    setLoading(true)
    try {
      const rows = await api.readHonors(config)
      if (!mountedRef.current) return false
      setHonors(rows.map(hydrateHonor))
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

  const refreshReference = React.useCallback(async (): Promise<boolean> => {
    setReferenceLoading(true)
    try {
      const data = await api.readHonorReference(config)
      if (!mountedRef.current) return false
      setReference(hydrateHonorReference(data))
      setReferenceLoaded(true)
      setReferenceError(null)
      return true
    } catch (err) {
      if (mountedRef.current) setReferenceError(friendlyMessage(err))
      return false
    } finally {
      if (mountedRef.current) setReferenceLoading(false)
    }
  }, [config])

  React.useEffect(() => {
    void refreshHonors()
  }, [refreshHonors])

  React.useEffect(() => {
    void refreshReference()
  }, [refreshReference])

  const createHonor = React.useCallback(
    async (payload: HonorPayload): Promise<Honor> => {
      if (!mountedRef.current) {
        throw new ApiError(
          "Sesi berakhir sebelum daftar honor tersimpan. Masuk kembali lalu coba lagi.",
          "server",
        )
      }
      const clean = normalizeHonorPayload(payload, referenceRef.current)
      const created = hydrateHonor(await api.createHonor(config, clean))
      if (mountedRef.current) {
        setHonors((prev) => [created, ...prev.filter((item) => item.ID !== created.ID)])
        setLastSync(Date.now())
      }
      return created
    },
    [config],
  )

  const updateHonor = React.useCallback(
    async (id: string, payload: HonorPayload): Promise<Honor> => {
      if (!mountedRef.current) {
        throw new ApiError(
          "Sesi berakhir sebelum daftar honor tersimpan. Masuk kembali lalu coba lagi.",
          "server",
        )
      }
      const clean = normalizeHonorPayload(payload, referenceRef.current)
      const updated = hydrateHonor(await api.updateHonor(config, id, clean))
      if (mountedRef.current) {
        setHonors((prev) => prev.map((item) => (item.ID === id ? updated : item)))
        setLastSync(Date.now())
      }
      return updated
    },
    [config],
  )

  const removeHonor = React.useCallback(
    async (id: string): Promise<void> => {
      if (!mountedRef.current) {
        throw new ApiError(
          "Sesi berakhir sebelum daftar honor dihapus. Masuk kembali lalu coba lagi.",
          "server",
        )
      }
      await api.removeHonor(config, id)
      if (!mountedRef.current) return
      setHonors((prev) => prev.filter((item) => item.ID !== id))
      setLastSync(Date.now())
    },
    [config],
  )

  const saveReference = React.useCallback(
    async (next: HonorReference): Promise<HonorReference> => {
      if (!mountedRef.current) {
        throw new ApiError(
          "Sesi berakhir sebelum referensi tersimpan. Masuk kembali lalu coba lagi.",
          "server",
        )
      }
      setReferenceSaving(true)
      try {
        const clean = normalizeHonorReference(next)
        const saved = hydrateHonorReference(await api.saveHonorReference(config, clean))
        if (mountedRef.current) {
          setReference(saved)
          setReferenceLoaded(true)
          setReferenceError(null)
        }
        return saved
      } finally {
        if (mountedRef.current) setReferenceSaving(false)
      }
    },
    [config],
  )

  const value = React.useMemo<HonorContextValue>(
    () => ({
      honors,
      loading,
      error,
      lastSync,
      refreshHonors,
      createHonor,
      updateHonor,
      removeHonor,
      reference,
      referenceLoading,
      referenceLoaded,
      referenceSaving,
      referenceError,
      refreshReference,
      saveReference,
    }),
    [
      honors,
      loading,
      error,
      lastSync,
      refreshHonors,
      createHonor,
      updateHonor,
      removeHonor,
      reference,
      referenceLoading,
      referenceLoaded,
      referenceSaving,
      referenceError,
      refreshReference,
      saveReference,
    ],
  )

  return <HonorContext.Provider value={value}>{children}</HonorContext.Provider>
}

export function useHonors(): HonorContextValue {
  const ctx = React.useContext(HonorContext)
  if (!ctx) throw new Error("useHonors harus dipakai di dalam HonorProvider")
  return ctx
}
