import * as React from "react"
import { api, ApiError, friendlyMessage, type ApiConfig } from "@/lib/api"
import { hydrateRecord } from "@/lib/normalize"
import type { BahanAjar, BahanAjarPayload } from "@/lib/types"

export interface Session {
  url: string
  key: string
  remembered: boolean
}

interface RecordsContextValue {
  records: BahanAjar[]
  archive: BahanAjar[]
  syncing: boolean
  archiveLoading: boolean
  error: string | null
  archiveError: string | null
  lastSync: number
  refresh: () => Promise<boolean>
  refreshArchive: () => Promise<boolean>
  create: (payload: BahanAjarPayload) => Promise<BahanAjar>
  update: (id: string, payload: BahanAjarPayload) => Promise<BahanAjar>
  remove: (id: string) => Promise<void>
  restore: (id: string) => Promise<void>
}

const RecordsContext = React.createContext<RecordsContextValue | null>(null)

interface RecordsProviderProps {
  session: Session
  initialRecords: BahanAjar[]
  children: React.ReactNode
}

export function RecordsProvider({ session, initialRecords, children }: RecordsProviderProps) {
  const config = React.useMemo<ApiConfig>(
    () => ({ url: session.url, key: session.key }),
    [session.url, session.key],
  )

  const [records, setRecords] = React.useState<BahanAjar[]>(initialRecords)
  const [archive, setArchive] = React.useState<BahanAjar[]>([])
  const [syncing, setSyncing] = React.useState(false)
  const [archiveLoading, setArchiveLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [archiveError, setArchiveError] = React.useState<string | null>(null)
  const [lastSync, setLastSync] = React.useState<number>(() => Date.now())

  const mountedRef = React.useRef(true)
  const recordsRef = React.useRef(records)
  const archiveRef = React.useRef(archive)

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  React.useEffect(() => {
    recordsRef.current = records
  }, [records])

  React.useEffect(() => {
    archiveRef.current = archive
  }, [archive])

  const refreshArchive = React.useCallback(async (): Promise<boolean> => {
    try {
      const rows = await api.readObsolete(config)
      if (mountedRef.current) {
        setArchive(rows.map(hydrateRecord))
        setArchiveError(null)
        setArchiveLoading(false)
      }
      return true
    } catch (err) {
      if (mountedRef.current) {
        setArchiveError(friendlyMessage(err))
        setArchiveLoading(false)
      }
      return false
    }
  }, [config])

  // Muat arsip sekali saat pertama kali terhubung.
  React.useEffect(() => {
    let cancelled = false
    api
      .readObsolete(config)
      .then((rows) => {
        if (cancelled) return
        setArchive(rows.map(hydrateRecord))
        setArchiveError(null)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setArchiveError(friendlyMessage(err))
      })
      .finally(() => {
        if (!cancelled) setArchiveLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [config])

  const refresh = React.useCallback(async (): Promise<boolean> => {
    setSyncing(true)
    const [mainResult, archiveResult] = await Promise.allSettled([
      api.readAll(config),
      api.readObsolete(config),
    ])
    if (!mountedRef.current) return false

    let mainOk = false
    if (mainResult.status === "fulfilled") {
      setRecords(mainResult.value.map(hydrateRecord))
      setError(null)
      setLastSync(Date.now())
      mainOk = true
    } else {
      setError(friendlyMessage(mainResult.reason))
    }

    if (archiveResult.status === "fulfilled") {
      setArchive(archiveResult.value.map(hydrateRecord))
      setArchiveError(null)
    } else {
      setArchiveError(friendlyMessage(archiveResult.reason))
    }
    setArchiveLoading(false)
    setSyncing(false)
    return mainOk
  }, [config])

  const create = React.useCallback(
    async (payload: BahanAjarPayload): Promise<BahanAjar> => {
      // Pengaman untuk impor berurutan: hentikan pengiriman bila sesi sudah tidak aktif
      // (misalnya pengguna keluar saat impor masih berjalan).
      if (!mountedRef.current) {
        throw new ApiError(
          "Sesi berakhir sebelum impor selesai. Masuk kembali lalu ulangi impor.",
          "server",
        )
      }
      const created = hydrateRecord(await api.create(config, payload))
      if (mountedRef.current) {
        setRecords((prev) => [created, ...prev.filter((item) => item.ID !== created.ID)])
        setLastSync(Date.now())
      }
      return created
    },
    [config],
  )

  const update = React.useCallback(
    async (id: string, payload: BahanAjarPayload): Promise<BahanAjar> => {
      const updated = hydrateRecord(await api.update(config, id, payload))
      if (mountedRef.current) {
        setRecords((prev) => prev.map((item) => (item.ID === id ? updated : item)))
        setLastSync(Date.now())
      }
      return updated
    },
    [config],
  )

  const remove = React.useCallback(
    async (id: string): Promise<void> => {
      const target = recordsRef.current.find((item) => item.ID === id)
      await api.remove(config, id)
      if (!mountedRef.current) return
      setRecords((prev) => prev.filter((item) => item.ID !== id))
      if (target) {
        setArchive((prev) => (prev.some((item) => item.ID === id) ? prev : [target, ...prev]))
      }
      setLastSync(Date.now())
      // Sinkronkan ulang arsip agar urutannya sama dengan sheet "obselete".
      void refreshArchive()
    },
    [config, refreshArchive],
  )

  const restore = React.useCallback(
    async (id: string): Promise<void> => {
      if (recordsRef.current.some((item) => item.ID === id)) {
        throw new ApiError(
          "Data dengan ID yang sama sudah ada di database utama. Pemulihan dibatalkan agar tidak membuat data ganda.",
          "server",
        )
      }
      const target = archiveRef.current.find((item) => item.ID === id)
      await api.restore(config, id)
      if (!mountedRef.current) return
      setArchive((prev) => prev.filter((item) => item.ID !== id))
      if (target) {
        setRecords((prev) => (prev.some((item) => item.ID === id) ? prev : [...prev, target]))
      }
      setLastSync(Date.now())
      void refresh()
    },
    [config, refresh],
  )

  const value = React.useMemo<RecordsContextValue>(
    () => ({
      records,
      archive,
      syncing,
      archiveLoading,
      error,
      archiveError,
      lastSync,
      refresh,
      refreshArchive,
      create,
      update,
      remove,
      restore,
    }),
    [
      records,
      archive,
      syncing,
      archiveLoading,
      error,
      archiveError,
      lastSync,
      refresh,
      refreshArchive,
      create,
      update,
      remove,
      restore,
    ],
  )

  return <RecordsContext.Provider value={value}>{children}</RecordsContext.Provider>
}

export function useRecords(): RecordsContextValue {
  const ctx = React.useContext(RecordsContext)
  if (!ctx) throw new Error("useRecords harus dipakai di dalam RecordsProvider")
  return ctx
}
