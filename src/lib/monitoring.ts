import { hitungHonorTotals } from "./honor"
import { parseSkItems } from "./normalize"
import { ND_OPTIONS, PROGRESS_OPTIONS, type BahanAjar, type Checklist, type Honor, type SkItem } from "./types"

/** Ringkasan dokumen yang sudah dibuat untuk satu judul bahan ajar. */
export interface MonitoringSummary {
  record: BahanAjar
  /** Status ND ke KEU apa adanya (sudah di-trim); kosong bila belum diisi. */
  ndStatus: string
  /** Semua SK dari DAFTAR_SK, diurutkan tahun terbaru lebih dulu. */
  skItems: SkItem[]
  /** Checklist tertaut, terbaru diperbarui lebih dulu. */
  checklists: Checklist[]
  /** Daftar honor tertaut, terbaru diperbarui lebih dulu. */
  honors: Honor[]
}

/** Kolom/field yang bisa dipakai untuk mengurutkan daftar monitoring. */
export type MonitoringSortKey =
  | "judul"
  | "status"
  | "nd"
  | "sk"
  | "checklist"
  | "honor"
  | "updated"
  | "dokumen"

export type SortDirection = "asc" | "desc"

export interface MonitoringSortState {
  key: MonitoringSortKey
  dir: SortDirection
}

export interface MonitoringStats {
  total: number
  /** Judul dengan ND berstatus Kirim atau Tanpa Honor. */
  ndDone: number
  skReady: number
  checklistReady: number
  honorReady: number
}

export const MONITORING_SORT_OPTIONS: readonly { value: MonitoringSortKey; label: string }[] = [
  { value: "judul", label: "Judul" },
  { value: "status", label: "Status penulisan" },
  { value: "nd", label: "ND ke KEU" },
  { value: "sk", label: "SK semua tahun" },
  { value: "checklist", label: "Daftar checklist" },
  { value: "honor", label: "Daftar honor" },
  { value: "updated", label: "Terakhir diperbarui" },
  { value: "dokumen", label: "Jumlah dokumen" },
]

/** Arah bawaan saat sebuah kolom dipilih: teks/status naik, angka/tanggal turun. */
export function defaultSortDirection(key: MonitoringSortKey): SortDirection {
  return key === "judul" || key === "status" || key === "nd" ? "asc" : "desc"
}

function timeOf(value: string): number {
  if (!value) return 0
  const time = new Date(value).getTime()
  return Number.isNaN(time) ? 0 : time
}

function compareText(a: string, b: string): number {
  return a.localeCompare(b, "id-ID", { numeric: true, sensitivity: "base" })
}

function compareUpdatedDesc<
  T extends { ID: string; CREATED_AT: string; UPDATED_AT: string },
>(a: T, b: T): number {
  const byUpdated = timeOf(b.UPDATED_AT || b.CREATED_AT) - timeOf(a.UPDATED_AT || a.CREATED_AT)
  if (byUpdated !== 0) return byUpdated
  return compareText(a.ID, b.ID)
}

function yearNumber(year: string): number {
  const match = /(\d{4})/.exec(year)
  return match ? Number(match[1]) : 0
}

/** Semua SK diurutkan tahun terbaru lebih dulu; tahun kosong/tidak valid di akhir. */
export function sortSkItems(items: readonly SkItem[]): SkItem[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const diff = yearNumber(b.item.year) - yearNumber(a.item.year)
      if (diff !== 0) return diff
      return a.index - b.index
    })
    .map((entry) => entry.item)
}

/** Hanya izinkan http(s) atau tautan domain tanpa skema; selain itu tidak dijadikan tautan. */
export function skHref(url: string): string | null {
  const value = url.trim()
  if (!value) return null
  if (/^https?:\/\//i.test(value)) return value
  if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(value)) return `https://${value}`
  return null
}

export function skLabel(sk: SkItem): string {
  const year = sk.year.trim()
  return year ? `SK ${year}` : "Lihat SK"
}

/** Kelompokkan dokumen per ID bahan ajar, lalu urutkan yang terbaru lebih dulu. */
function groupByRecord<
  T extends { ID: string; ID_BAHAN_AJAR: string; CREATED_AT: string; UPDATED_AT: string },
>(items: readonly T[]): Map<string, T[]> {
  const grouped = new Map<string, T[]>()
  for (const item of items) {
    const key = item.ID_BAHAN_AJAR.trim()
    if (!key) continue
    const list = grouped.get(key)
    if (list) list.push(item)
    else grouped.set(key, [item])
  }
  for (const list of grouped.values()) list.sort(compareUpdatedDesc)
  return grouped
}

/**
 * Susun ringkasan monitoring per judul: ND ke KEU dan semua SK diambil dari
 * record Bahan Ajar; checklist dan honor dikelompokkan dari dokumen tertaut.
 */
export function buildMonitoring(
  records: readonly BahanAjar[],
  checklists: readonly Checklist[],
  honors: readonly Honor[],
): MonitoringSummary[] {
  const checklistByRecord = groupByRecord(checklists)
  const honorByRecord = groupByRecord(honors)
  return records.map((record) => ({
    record,
    ndStatus: record.ND_KE_KEU.trim(),
    skItems: sortSkItems(
      parseSkItems(record.DAFTAR_SK).filter((item) => item.year.trim() || item.url.trim()),
    ),
    checklists: checklistByRecord.get(record.ID.trim()) ?? [],
    honors: honorByRecord.get(record.ID.trim()) ?? [],
  }))
}

function isNdDone(status: string): boolean {
  const key = status.trim().toLocaleLowerCase("id-ID")
  return key === "kirim" || key === "tanpa honor"
}

export function monitoringStats(rows: readonly MonitoringSummary[]): MonitoringStats {
  let ndDone = 0
  let skReady = 0
  let checklistReady = 0
  let honorReady = 0
  for (const row of rows) {
    if (isNdDone(row.ndStatus)) ndDone += 1
    if (row.skItems.length > 0) skReady += 1
    if (row.checklists.length > 0) checklistReady += 1
    if (row.honors.length > 0) honorReady += 1
  }
  return { total: rows.length, ndDone, skReady, checklistReady, honorReady }
}

/** Jumlah dokumen yang sudah dibuat untuk satu judul (SK + checklist + honor). */
export function documentCount(row: MonitoringSummary): number {
  return row.skItems.length + row.checklists.length + row.honors.length
}

/** Total honor dibayarkan (setelah potongan PPh) dari semua daftar honor. */
export function totalHonorDibayar(honors: readonly Honor[]): number {
  let total = 0
  for (const honor of honors) total += hitungHonorTotals(honor.ROWS).dibayar
  return total
}

/** Cari berdasarkan judul, identitas bahan ajar, dan isi dokumen yang tertaut. */
export function filterMonitoring(
  rows: readonly MonitoringSummary[],
  query: string,
): MonitoringSummary[] {
  const tokens = query.toLocaleLowerCase("id-ID").trim().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return [...rows]
  return rows.filter((row) => {
    const record = row.record
    const haystack = [
      record.JUDUL,
      record.ID,
      record.JENIS_BAHAN_AJAR,
      record.PRODI,
      record.PROGRESS_PENULISAN,
      record.TIM_PENYUSUN,
      record.ND_KE_KEU,
      ...row.skItems.flatMap((sk) => [sk.year, sk.url]),
      ...row.checklists.flatMap((checklist) => [
        checklist.JUDUL,
        checklist.MATA_KULIAH,
        checklist.NAMA_PENULIS.join(", "),
        checklist.REVIEWER_KEILMUAN.join(", "),
        checklist.EDITOR.join(", "),
        checklist.EDITOR_TATA_LETAK.join(", "),
      ]),
      ...row.honors.flatMap((honor) => [honor.JUDUL, honor.URAIAN, honor.TANGGAL]),
    ]
      .join("\n")
      .toLocaleLowerCase("id-ID")
    return tokens.every((token) => haystack.includes(token))
  })
}

/** Peringkat status penulisan mengikuti urutan opsi baku (Usulan Baru → Drop); kosong/tak dikenal di akhir. */
function progressRank(status: string): number {
  const key = status.trim().toLocaleLowerCase("id-ID")
  if (!key) return PROGRESS_OPTIONS.length + 1
  const index = PROGRESS_OPTIONS.findIndex((option) => option.toLocaleLowerCase("id-ID") === key)
  return index === -1 ? PROGRESS_OPTIONS.length : index
}

/** Peringkat ND ke KEU mengikuti urutan opsi baku (Belum → Tanpa Honor); kosong/tak dikenal di akhir. */
function ndRank(status: string): number {
  const key = status.trim().toLocaleLowerCase("id-ID")
  if (!key) return ND_OPTIONS.length + 1
  const index = ND_OPTIONS.findIndex((option) => option.toLocaleLowerCase("id-ID") === key)
  return index === -1 ? ND_OPTIONS.length : index
}

/** Tahun SK terbaru pada satu judul (0 bila belum punya SK bertahun). */
function latestSkYear(row: MonitoringSummary): number {
  let latest = 0
  for (const sk of row.skItems) {
    const match = /(\d{4})/.exec(sk.year)
    if (match) latest = Math.max(latest, Number(match[1]))
  }
  return latest
}

function compareNumber(a: number, b: number, dir: SortDirection): number {
  return dir === "asc" ? a - b : b - a
}

/**
 * Urutkan daftar monitoring berdasarkan kolom yang dipilih (naik/turun).
 * Seri selalu dipecah dengan judul A-Z lalu ID agar urutan stabil.
 */
export function sortMonitoring(
  rows: readonly MonitoringSummary[],
  sort: MonitoringSortState,
): MonitoringSummary[] {
  const dir = sort.dir
  const list = [...rows]
  list.sort((a, b) => {
    let diff = 0
    switch (sort.key) {
      case "judul": {
        diff = compareText(a.record.JUDUL, b.record.JUDUL)
        if (dir === "desc") diff = -diff
        break
      }
      case "status":
        diff = compareNumber(
          progressRank(a.record.PROGRESS_PENULISAN),
          progressRank(b.record.PROGRESS_PENULISAN),
          dir,
        )
        break
      case "nd":
        diff = compareNumber(ndRank(a.ndStatus), ndRank(b.ndStatus), dir)
        break
      case "sk":
        diff = compareNumber(latestSkYear(a), latestSkYear(b), dir)
        if (diff === 0) diff = compareNumber(a.skItems.length, b.skItems.length, dir)
        break
      case "checklist":
        diff = compareNumber(a.checklists.length, b.checklists.length, dir)
        break
      case "honor":
        diff = compareNumber(totalHonorDibayar(a.honors), totalHonorDibayar(b.honors), dir)
        if (diff === 0) diff = compareNumber(a.honors.length, b.honors.length, dir)
        break
      case "updated":
        diff = compareNumber(
          timeOf(a.record.UPDATED_AT || a.record.CREATED_AT),
          timeOf(b.record.UPDATED_AT || b.record.CREATED_AT),
          dir,
        )
        break
      case "dokumen":
        diff = compareNumber(documentCount(a), documentCount(b), dir)
        break
    }
    if (diff !== 0) return diff
    const byTitle = compareText(a.record.JUDUL, b.record.JUDUL)
    if (byTitle !== 0) return byTitle
    return compareText(a.record.ID, b.record.ID)
  })
  return list
}
