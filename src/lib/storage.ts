import { DEFAULT_API_URL } from "./constants"

const KEYS = {
  apiUrl: "ba.api_url",
  sessionKey: "ba.session_key",
  rememberedKey: "ba.remembered_key",
  theme: "ba.theme",
  syncInterval: "ba.sync_interval",
  recordsView: "ba.records_view",
} as const

function safeGet(storage: "local" | "session", key: string): string | null {
  try {
    return (storage === "local" ? window.localStorage : window.sessionStorage).getItem(key)
  } catch {
    return null
  }
}

function safeSet(storage: "local" | "session", key: string, value: string): void {
  try {
    const target = storage === "local" ? window.localStorage : window.sessionStorage
    target.setItem(key, value)
  } catch {
    /* penyimpanan diblokir: abaikan */
  }
}

function safeRemove(storage: "local" | "session", key: string): void {
  try {
    const target = storage === "local" ? window.localStorage : window.sessionStorage
    target.removeItem(key)
  } catch {
    /* abaikan */
  }
}

export interface StoredCredentials {
  url: string
  key: string
  remembered: boolean
}

export function getStoredUrl(): string {
  return safeGet("local", KEYS.apiUrl) || DEFAULT_API_URL
}

export function loadCredentials(): StoredCredentials | null {
  const url = getStoredUrl()
  const remembered = safeGet("local", KEYS.rememberedKey)
  if (remembered) return { url, key: remembered, remembered: true }
  const sessionKey = safeGet("session", KEYS.sessionKey)
  if (sessionKey) return { url, key: sessionKey, remembered: false }
  return null
}

export function loadRememberedState(): { url: string; key: string | null; remembered: boolean } {
  const remembered = safeGet("local", KEYS.rememberedKey)
  const sessionKey = safeGet("session", KEYS.sessionKey)
  return {
    url: getStoredUrl(),
    key: remembered ?? sessionKey,
    // Bawaan: kunci disimpan di perangkat ini (keputusan "a"), kecuali sesi
    // sebelumnya memang memilih tidak disimpan.
    remembered: remembered !== null ? true : sessionKey ? false : true,
  }
}

export function saveCredentials(url: string, key: string, remember: boolean): void {
  safeSet("local", KEYS.apiUrl, url)
  safeRemove("local", KEYS.rememberedKey)
  safeRemove("session", KEYS.sessionKey)
  if (remember) safeSet("local", KEYS.rememberedKey, key)
  else safeSet("session", KEYS.sessionKey, key)
}

export function clearCredentials(): void {
  safeRemove("local", KEYS.rememberedKey)
  safeRemove("session", KEYS.sessionKey)
}

export type ThemePreference = "light" | "dark" | "system"

export function loadTheme(): ThemePreference {
  const stored = safeGet("local", KEYS.theme)
  return stored === "dark" || stored === "system" || stored === "light" ? stored : "light"
}

export function saveTheme(theme: ThemePreference): void {
  safeSet("local", KEYS.theme, theme)
}

/** Interval sinkron otomatis dalam menit: 0 = manual, 5, atau 15. */
export type SyncIntervalMinutes = 0 | 5 | 15

/** Opsi tampilan halaman Bahan Ajar: daftar (tabel/kartu) atau Gantt chart riwayat. */
export type RecordsViewMode = "list" | "gantt"

export function loadRecordsView(): RecordsViewMode {
  return safeGet("local", KEYS.recordsView) === "gantt" ? "gantt" : "list"
}

export function saveRecordsView(mode: RecordsViewMode): void {
  safeSet("local", KEYS.recordsView, mode)
}

export const SYNC_INTERVAL_OPTIONS: readonly SyncIntervalMinutes[] = [0, 5, 15]

export function loadSyncInterval(): SyncIntervalMinutes {
  const raw = Number(safeGet("local", KEYS.syncInterval))
  return raw === 5 || raw === 15 ? raw : 0
}

export function saveSyncInterval(minutes: SyncIntervalMinutes): void {
  safeSet("local", KEYS.syncInterval, String(minutes))
}

/**
 * Hapus preferensi lokal (tema & interval sinkron). Kredensial dan data di
 * Google Sheets tidak disentuh.
 */
export function clearLocalPreferences(): void {
  safeRemove("local", KEYS.theme)
  safeRemove("local", KEYS.syncInterval)
}
