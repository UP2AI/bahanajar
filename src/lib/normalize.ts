import type { BahanAjar, BahanAjarPayload, HistoryEntry, SkItem } from "./types"

type UnknownRecord = Record<string, unknown>

function normalizedKey(key: string): string {
  return key.toUpperCase().replace(/[^A-Z0-9]/g, "")
}

function asRecord(raw: unknown): UnknownRecord {
  return raw !== null && typeof raw === "object" && !Array.isArray(raw) ? (raw as UnknownRecord) : {}
}

function pick(map: Map<string, unknown>, ...keys: string[]): unknown {
  for (const key of keys) {
    const value = map.get(normalizedKey(key))
    if (value !== undefined && value !== null) return value
  }
  return undefined
}

function toText(value: unknown): string {
  if (value === null || value === undefined) return ""
  if (typeof value === "string") return value
  if (typeof value === "boolean") return value ? "Ya" : ""
  if (typeof value === "number") return String(value)
  return ""
}

/** Angka longgar: mendukung "1.500.000", "Rp 1.250.000", "12,5", "25%". */
export function parseLooseNumber(value: unknown): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0
  if (typeof value === "boolean") return value ? 1 : 0
  if (value === null || value === undefined) return 0
  let s = String(value)
    .trim()
    .replace(/rp\.?/gi, "")
    .replace(/\s+/g, "")
    .replace(/%$/, "")
  if (!s) return 0
  const negative = s.startsWith("-")
  if (negative) s = s.slice(1)
  const hasDot = s.includes(".")
  const hasComma = s.includes(",")
  if (hasDot && hasComma) {
    // Format Indonesia: titik ribuan, koma desimal.
    s = s.replace(/\./g, "").replace(",", ".")
  } else if (hasDot) {
    if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "")
  } else if (hasComma) {
    if (/^\d{1,3}(,\d{3})+$/.test(s)) s = s.replace(/,/g, "")
    else s = s.replace(",", ".")
  }
  const n = Number(s)
  if (!Number.isFinite(n)) return 0
  return negative ? -n : n
}

/**
 * DAFTAR_SK bisa berupa JSON array ({year, url} / {tahun, link}), JSON string
 * bertingkat, array biasa, atau teks URL lama.
 */
export function parseSkItems(raw: unknown): SkItem[] {
  let value: unknown = raw
  for (let depth = 0; depth < 3 && typeof value === "string"; depth += 1) {
    const s = value.trim()
    if (!s) return []
    if (!/^[[{"]/.test(s)) break
    try {
      value = JSON.parse(s)
    } catch {
      break
    }
  }
  if (value === null || value === undefined || typeof value === "boolean") return []
  const list: unknown[] = Array.isArray(value)
    ? value
    : typeof value === "object"
      ? [value]
      : typeof value === "string" && value.trim()
        ? [value.trim()]
        : []
  const out: SkItem[] = []
  for (const item of list) {
    if (item === null || item === undefined) continue
    if (typeof item === "string") {
      const s = item.trim()
      if (s) out.push({ year: "", url: s })
      continue
    }
    if (typeof item === "object") {
      const map = new Map<string, unknown>()
      for (const [k, v] of Object.entries(item as UnknownRecord)) map.set(normalizedKey(k), v)
      const year = toText(pick(map, "year", "tahun", "nomor", "label")).trim()
      const url = toText(pick(map, "url", "link", "tautan", "href")).trim()
      if (year || url) out.push({ year, url })
    }
  }
  return out
}

export function serializeSk(items: SkItem[]): string {
  const cleaned = items
    .map((item) => ({ year: item.year.trim(), url: item.url.trim() }))
    .filter((item) => item.year || item.url)
  return JSON.stringify(cleaned)
}

export function parseHistory(raw: unknown): { entries: HistoryEntry[]; raw: string } {
  let rawText = ""
  if (typeof raw === "string") rawText = raw.trim()
  else if (raw !== null && raw !== undefined) rawText = JSON.stringify(raw)

  let value: unknown = raw
  for (let depth = 0; depth < 3 && typeof value === "string"; depth += 1) {
    const s = value.trim()
    if (!s) return { entries: [], raw: "" }
    if (!/^[[{"]/.test(s)) break
    try {
      value = JSON.parse(s)
    } catch {
      break
    }
  }
  if (value === null || value === undefined) return { entries: [], raw: rawText }

  const list: unknown[] = Array.isArray(value)
    ? value
    : typeof value === "object"
      ? [value]
      : []
  const entries: HistoryEntry[] = []
  for (const item of list) {
    if (item === null || item === undefined) continue
    if (typeof item === "string") {
      const s = item.trim()
      if (s) entries.push({ date: "", action: "CATATAN", details: s })
      continue
    }
    if (typeof item === "object") {
      const map = new Map<string, unknown>()
      for (const [k, v] of Object.entries(item as UnknownRecord)) map.set(normalizedKey(k), v)
      const date = toText(pick(map, "date", "at", "tanggal", "timestamp", "waktu")).trim()
      const action = (toText(pick(map, "action", "aksi", "type")).trim() || "UPDATE").toUpperCase()
      const details = toText(
        pick(map, "details", "detail", "keterangan", "description", "pesan"),
      ).trim()
      if (date || details) entries.push({ date, action, details })
    }
  }
  return { entries, raw: rawText }
}

/**
 * Menyeragamkan record dari API utama maupun arsip (sheet "obselete" yang
 * header-nya disalin dari sheet utama, mis. "TAHUN SK" / "HISTORI").
 */
export function hydrateRecord(raw: unknown): BahanAjar {
  const map = new Map<string, unknown>()
  for (const [k, v] of Object.entries(asRecord(raw))) map.set(normalizedKey(k), v)

  const skValue = pick(map, "DAFTAR_SK", "DAFTAR SK", "TAHUN SK", "TAHUN_SK")
  const historyValue = pick(map, "HISTORY", "HISTORI")
  const { entries, raw: historyRaw } = parseHistory(historyValue)

  let skString = ""
  if (typeof skValue === "string") skString = skValue
  else if (skValue !== undefined && skValue !== null) {
    try {
      skString = JSON.stringify(skValue)
    } catch {
      skString = ""
    }
  }

  return {
    ID: toText(pick(map, "ID", "id")).trim(),
    JUDUL: toText(pick(map, "JUDUL", "judul")),
    SIMILARITY: parseLooseNumber(pick(map, "SIMILARITY", "similarity")),
    JENIS_BAHAN_AJAR: toText(pick(map, "JENIS_BAHAN_AJAR", "JENIS BAHAN AJAR")),
    PROGRESS_PENULISAN: toText(pick(map, "PROGRESS_PENULISAN", "PROGRESS PENULISAN")),
    ND_KE_KEU: toText(pick(map, "ND_KE_KEU", "ND KE KEU")),
    SUDAH_TERBIT: toText(pick(map, "SUDAH_TERBIT", "SUDAH TERBIT")),
    PERSENTASE_PENYELESAIAN: parseLooseNumber(
      pick(map, "PERSENTASE_PENYELESAIAN", "PERSENTASE PENYELESAIAN"),
    ),
    TIM_EKSTERNAL_BPPK: toText(pick(map, "TIM_EKSTERNAL_BPPK", "TIM EKSTERNAL BPPK")),
    TOTAL_HONOR: parseLooseNumber(pick(map, "TOTAL_HONOR", "TOTAL HONOR")),
    PRODI: toText(pick(map, "PRODI", "prodi")),
    DAFTAR_SK: skString,
    HISTORY: entries,
    HISTORY_RAW: historyRaw,
    CATATAN: toText(pick(map, "CATATAN", "catatan")),
    TIM_PENYUSUN: toText(pick(map, "TIM_PENYUSUN", "TIM PENYUSUN")),
    CREATED_AT: toText(pick(map, "CREATED_AT", "CREATED AT")),
    UPDATED_AT: toText(pick(map, "UPDATED_AT", "UPDATED AT")),
    DELETED_AT: toText(pick(map, "DELETED_AT", "DELETED AT", "TANGGAL HAPUS")),
  }
}

/**
 * Persentase penyelesaian — disamakan persis dengan calculatePercentage()
 * di Apps Script: 50% jika progress "selesai", 50% jika ND "kirim" /
 * "tanpa honor" (case-insensitive, tanpa trim).
 */
export function completionOf(progress: string, nd: string): number {
  const p = String(progress ?? "").toLowerCase()
  const n = String(nd ?? "").toLowerCase()
  let pct = 0
  if (p === "selesai") pct += 50
  if (n === "kirim" || n === "tanpa honor") pct += 50
  return pct
}

/** Record yang dikirim ke server. Selalu lengkap agar fallback server konsisten. */
export function toPayload(record: BahanAjar): BahanAjarPayload {
  return {
    JUDUL: record.JUDUL.trim(),
    SIMILARITY: Math.round(record.SIMILARITY * 100) / 100,
    JENIS_BAHAN_AJAR: record.JENIS_BAHAN_AJAR.trim(),
    PROGRESS_PENULISAN: record.PROGRESS_PENULISAN.trim(),
    ND_KE_KEU: record.ND_KE_KEU.trim(),
    SUDAH_TERBIT: record.SUDAH_TERBIT.trim(),
    TIM_EKSTERNAL_BPPK: record.TIM_EKSTERNAL_BPPK.trim(),
    TOTAL_HONOR: Math.max(0, Math.round(record.TOTAL_HONOR)),
    PRODI: record.PRODI.trim(),
    DAFTAR_SK: parseSkItems(record.DAFTAR_SK).map((item) => ({
      year: item.year.trim(),
      url: item.url.trim(),
    })),
    CATATAN: record.CATATAN.trim(),
    TIM_PENYUSUN: record.TIM_PENYUSUN.trim(),
  }
}

/** Status terbit dianggap "belum" untuk nilai kosong / negatif yang umum. */
export function isPublished(value: string): boolean {
  const v = value.trim().toLowerCase()
  if (!v) return false
  if (["belum", "belum terbit", "tidak", "tidak terbit", "false", "no", "0", "-"].includes(v)) {
    return false
  }
  if (v.startsWith("belum")) return false
  return true
}

export function displayPublished(value: string): string {
  const v = value.trim()
  if (!v) return "Belum terbit"
  if (["belum", "belum terbit", "false", "0"].includes(v.toLowerCase())) return "Belum terbit"
  if (["true", "ya", "sudah", "sudah terbit"].includes(v.toLowerCase())) return "Sudah terbit"
  return v
}
