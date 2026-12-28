import { parseSkItems } from "./normalize"
import type { BahanAjar } from "./types"

const MIN_VALID_YEAR = 1900
const MAX_VALID_YEAR = 2199

/** Peristiwa perubahan pada satu bahan ajar (entri riwayat / turunan tanggal data). */
export interface GanttEvent {
  time: number
  date: string
  action: string
  details: string
  /** true bila peristiwa disusun dari CREATED_AT / UPDATED_AT, bukan entri riwayat. */
  derived: boolean
}

/** Tahun SK yang tercatat pada DAFTAR_SK (dikelompokkan per tahun). */
export interface GanttSkYear {
  year: number
  urls: string[]
}

export interface GanttRow {
  record: BahanAjar
  /**
   * Peristiwa bertanggal yang berada DI DALAM rentang tahun SK, urut naik.
   * Peristiwa di luar rentang tahun SK tidak dipakai agar tanggal edit
   * (mis. pembaruan data di tahun berikutnya) tidak memperpanjang rentang SK.
   */
  events: GanttEvent[]
  skYears: GanttSkYear[]
  /** Tahun SK paling awal & paling akhir; null bila belum ada tahun SK yang valid. */
  startYear: number | null
  endYear: number | null
}

export interface GanttModel {
  /** Baris ber-SK lebih dulu (tahun SK paling awal), baris tanpa tahun SK di akhir. */
  rows: GanttRow[]
  /** Seluruh tahun dari tahun SK paling awal s.d. paling akhir. */
  years: number[]
  minYear: number | null
  maxYear: number | null
  undated: number
}

function isValidYear(year: number): boolean {
  return Number.isInteger(year) && year >= MIN_VALID_YEAR && year <= MAX_VALID_YEAR
}

/** Baca tanggal ISO / teks tanggal menjadi epoch ms; null bila kosong atau tidak valid. */
export function parseTimeValue(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return null
    return Number.isNaN(new Date(value).getTime()) ? null : value
  }
  const text = String(value).trim()
  if (!text) return null
  const time = new Date(text).getTime()
  return Number.isNaN(time) ? null : time
}

/** Tahun dari teks SK, mis. "2025" → 2025; selain 4 digit tahun wajar diabaikan. */
export function parseSkYear(raw: string): number | null {
  const match = /^(\d{4})$/.exec(raw.trim())
  if (!match) return null
  const year = Number(match[1])
  return isValidYear(year) ? year : null
}

function sameLocalDay(a: number, b: number): boolean {
  const left = new Date(a)
  const right = new Date(b)
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  )
}

function compareTitle(a: BahanAjar, b: BahanAjar): number {
  const byTitle = a.JUDUL.localeCompare(b.JUDUL, "id-ID", { numeric: true, sensitivity: "base" })
  if (byTitle !== 0) return byTitle
  return a.ID.localeCompare(b.ID, "id-ID")
}

/** Semua peristiwa bertanggal (HISTORY + turunan CREATED_AT/UPDATED_AT), urut naik. */
function collectEvents(record: BahanAjar): GanttEvent[] {
  const events: GanttEvent[] = []

  for (const entry of record.HISTORY) {
    const time = parseTimeValue(entry.date)
    if (time === null || !isValidYear(new Date(time).getFullYear())) continue
    const action = entry.action.trim().toUpperCase() || "UPDATE"
    events.push({
      time,
      date: entry.date,
      action,
      details: entry.details.trim(),
      derived: false,
    })
  }
  events.sort((a, b) => a.time - b.time)

  // Lengkapi dengan tanggal dibuat / terakhir diperbarui bila belum terwakili
  // oleh entri riwayat pada hari yang sama (mis. data lama tanpa HISTORY).
  const addDerived = (raw: string, action: string, details: string) => {
    const time = parseTimeValue(raw)
    if (time === null || !isValidYear(new Date(time).getFullYear())) return
    if (events.some((event) => sameLocalDay(event.time, time))) return
    events.push({ time, date: raw, action, details, derived: true })
  }
  addDerived(record.CREATED_AT, "CREATE", "Bahan ajar ditambahkan")
  addDerived(record.UPDATED_AT, "UPDATE", "Terakhir diperbarui")
  events.sort((a, b) => a.time - b.time)
  return events
}

function buildRow(record: BahanAjar): GanttRow {
  const skMap = new Map<number, Set<string>>()
  for (const item of parseSkItems(record.DAFTAR_SK)) {
    const year = parseSkYear(item.year)
    if (year === null) continue
    const urls = skMap.get(year) ?? new Set<string>()
    const url = item.url.trim()
    if (url) urls.add(url)
    skMap.set(year, urls)
  }
  const skYears: GanttSkYear[] = [...skMap.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([year, urls]) => ({ year, urls: [...urls] }))

  // Rentang tahun bahan ajar = tahun SK saja (tahun penugasan/penyusunan).
  const startYear = skYears.length > 0 ? skYears[0].year : null
  const endYear = skYears.length > 0 ? skYears[skYears.length - 1].year : null

  // Riwayat perubahan hanya ditampilkan bila tanggalnya jatuh di dalam rentang SK.
  const events =
    startYear !== null && endYear !== null
      ? collectEvents(record).filter((event) => {
          const year = new Date(event.time).getFullYear()
          return year >= startYear && year <= endYear
        })
      : []

  return { record, events, skYears, startYear, endYear }
}

/**
 * Susun model Gantt chart dari daftar bahan ajar (biasanya hasil filter).
 * Rentang tahun tiap baris murni berasal dari tahun SK (`DAFTAR_SK`), yaitu tahun
 * penugasan/penyusunan bahan ajar; tanggal perubahan riwayat dan CREATED_AT/UPDATED_AT
 * tidak memperpanjang rentang. Baris diurutkan dari tahun SK paling awal, lalu tahun
 * SK akhir (rentang lebih panjang lebih dulu), lalu judul; bahan ajar tanpa tahun SK
 * yang valid diletakkan di akhir.
 */
export function buildGantt(records: readonly BahanAjar[]): GanttModel {
  const rows = records.map(buildRow)
  rows.sort((a, b) => {
    const aDated = a.startYear !== null && a.endYear !== null
    const bDated = b.startYear !== null && b.endYear !== null
    if (aDated && !bDated) return -1
    if (!aDated && bDated) return 1
    if (aDated && bDated) {
      if (a.startYear !== b.startYear) return (a.startYear as number) - (b.startYear as number)
      if (a.endYear !== b.endYear) return (b.endYear as number) - (a.endYear as number)
    }
    return compareTitle(a.record, b.record)
  })

  const dated = rows.filter((row) => row.startYear !== null && row.endYear !== null)
  const minYear = dated.length ? Math.min(...dated.map((row) => row.startYear as number)) : null
  const maxYear = dated.length ? Math.max(...dated.map((row) => row.endYear as number)) : null
  const years: number[] = []
  if (minYear !== null && maxYear !== null) {
    for (let year = minYear; year <= maxYear; year += 1) years.push(year)
  }

  return { rows, years, minYear, maxYear, undated: rows.length - dated.length }
}

function spanOf(minYear: number, maxYear: number): number {
  return Math.max(1, maxYear - minYear + 1)
}

/** Tahun pecahan (mis. 2026,82) untuk suatu waktu; dipakai untuk posisi titik di sumbu tahun. */
export function yearFraction(time: number): number {
  const date = new Date(time)
  const year = date.getFullYear()
  const start = new Date(year, 0, 1).getTime()
  const end = new Date(year + 1, 0, 1).getTime()
  return year + (time - start) / Math.max(1, end - start)
}

/** Posisi (0–100%) suatu waktu pada sumbu tahun minYear..maxYear. */
export function timePercent(time: number, minYear: number, maxYear: number): number {
  const percent = ((yearFraction(time) - minYear) / spanOf(minYear, maxYear)) * 100
  return Math.min(100, Math.max(0, percent))
}

/** Posisi tengah kolom satu tahun (0–100%). */
export function yearCenterPercent(year: number, minYear: number, maxYear: number): number {
  return ((year - minYear + 0.5) / spanOf(minYear, maxYear)) * 100
}

/** Posisi kiri & lebar batang rentang tahun (0–100%) pada sumbu tahun. */
export function rangePercent(
  startYear: number,
  endYear: number,
  minYear: number,
  maxYear: number,
): { left: number; width: number } {
  const span = spanOf(minYear, maxYear)
  const left = Math.min(100, Math.max(0, ((startYear - minYear) / span) * 100))
  const rawWidth = ((endYear - startYear + 1) / span) * 100
  const width = Math.min(100 - left, Math.max(0, rawWidth))
  return { left, width }
}

/** Label rentang tahun: "2026" atau "2025 – 2026". */
export function formatYearRange(startYear: number, endYear: number): string {
  return startYear === endYear ? String(startYear) : `${startYear} – ${endYear}`
}
