import readXlsxFile, { type Row } from "read-excel-file/universal-single-thread"
import {
  formatBytes,
  importFieldForHeader,
  IMPORT_REQUIRED_COLUMNS,
  MAX_IMPORT_FILE_BYTES,
  MAX_IMPORT_HONOR,
  MAX_IMPORT_ROW_COUNT,
  SK_SLOT_COUNT,
  type ImportField,
} from "./excel-schema"
import { parseLooseNumber } from "./normalize"
import { bestMatch, type TitleEntry } from "./similarity"
import {
  JENIS_OPTIONS,
  ND_OPTIONS,
  PRODI_OPTIONS,
  PROGRESS_OPTIONS,
  type BahanAjar,
  type BahanAjarPayload,
  type SkItem,
} from "./types"

type RawCell = string | number | boolean | Date | null | undefined

/** Satu baris data hasil pembacaan file impor (sudah divalidasi). */
export interface ImportRow {
  /** Nomor baris asli di Excel (1-based, termasuk baris header). */
  rowNumber: number
  judul: string
  jenis: string
  prodi: string
  progress: string
  nd: string
  similarity: number
  similarityAuto: boolean
  honor: number
  terbit: string
  skCount: number
  /** Terisi hanya jika baris valid dan siap dikirim ke server. */
  payload: BahanAjarPayload | null
  errors: string[]
}

export interface ImportParseResult {
  rows: ImportRow[]
  /** Galat tingkat file (format, header, batas); bila terisi, `rows` kosong. */
  fatalError: string | null
  sheetName: string | null
}

const SIMILARITY_ERROR =
  "Similarity harus berupa angka 0-100, atau kosongkan agar dihitung otomatis."
const HONOR_ERROR =
  "Total Honor harus berupa angka rupiah 0 atau lebih, mis. 3000000 atau Rp 3.000.000."

function failure(fatalError: string): ImportParseResult {
  return { rows: [], fatalError, sheetName: null }
}

function dateText(value: Date): string {
  if (Number.isNaN(value.getTime())) return ""
  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, "0")
  const day = String(value.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

/** Teks sel yang aman untuk ditampilkan/dikirim (angka, tanggal, dan boolean ikut dikonversi). */
export function cellText(value: RawCell): string {
  if (value === null || value === undefined) return ""
  if (typeof value === "string") return value.trim()
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : ""
  if (typeof value === "boolean") return value ? "Ya" : "Tidak"
  return dateText(value)
}

function excerpt(value: string, max = 48): string {
  const flat = value.replace(/\s+/g, " ").trim()
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat
}

function matchOption(raw: string, options: readonly string[]): string | null {
  const key = raw.trim().replace(/\s+/g, " ").toLowerCase()
  if (!key) return null
  return options.find((option) => option.toLowerCase() === key) ?? null
}

function autoSimilarity(
  judul: string,
  entries: TitleEntry[],
): { value: number; auto: boolean; error: string | null } {
  const match = bestMatch(judul, entries)
  return { value: match ? Math.round(match.score * 100) / 100 : 0, auto: true, error: null }
}

function parseSimilarityCell(
  cell: RawCell,
  judul: string,
  entries: TitleEntry[],
): { value: number; auto: boolean; error: string | null } {
  if (cell === null || cell === undefined) return autoSimilarity(judul, entries)
  if (typeof cell === "number") {
    if (!Number.isFinite(cell)) return { value: 0, auto: false, error: SIMILARITY_ERROR }
    // Sel berformat persen di Excel tersimpan sebagai pecahan (mis. 45% -> 0,45).
    const percentAdjusted = cell > 0 && cell < 1 ? cell * 100 : cell
    const rounded = Math.round(percentAdjusted * 100) / 100
    if (rounded < 0 || rounded > 100) return { value: 0, auto: false, error: SIMILARITY_ERROR }
    return { value: rounded, auto: false, error: null }
  }
  if (typeof cell !== "string") return { value: 0, auto: false, error: SIMILARITY_ERROR }
  const text = cell.trim()
  if (!text) return autoSimilarity(judul, entries)
  const compact = text.replace(/\s+/g, "")
  // Teks "45%" atau "45 %" sudah dalam satuan persen; teks "0,45" dibaca apa adanya.
  const numeric = (compact.endsWith("%") ? compact.slice(0, -1) : compact).replace(/,/g, ".")
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(numeric)) {
    return { value: 0, auto: false, error: SIMILARITY_ERROR }
  }
  const parsed = Number(numeric)
  if (!Number.isFinite(parsed)) return { value: 0, auto: false, error: SIMILARITY_ERROR }
  const rounded = Math.round(parsed * 100) / 100
  if (rounded < 0 || rounded > 100) return { value: 0, auto: false, error: SIMILARITY_ERROR }
  return { value: rounded, auto: false, error: null }
}

function parseHonorCell(cell: RawCell): { value: number; error: string | null } {
  if (cell === null || cell === undefined) return { value: 0, error: null }
  if (typeof cell === "number") {
    if (!Number.isFinite(cell) || cell < 0 || cell > MAX_IMPORT_HONOR) {
      return { value: 0, error: HONOR_ERROR }
    }
    return { value: Math.round(cell), error: null }
  }
  if (typeof cell !== "string") return { value: 0, error: HONOR_ERROR }
  const trimmed = cell.trim()
  if (!trimmed) return { value: 0, error: null }
  const text = trimmed
    .replace(/\s+/g, "")
    .replace(/^rp\.?/i, "")
    .replace(/[.,]-$/, "")
  if (!text || !/^[\d.,]+$/.test(text) || !/\d/.test(text)) {
    return { value: 0, error: HONOR_ERROR }
  }
  const value = parseLooseNumber(text)
  if (!Number.isFinite(value) || value < 0 || value > MAX_IMPORT_HONOR) {
    return { value: 0, error: HONOR_ERROR }
  }
  // parseLooseNumber mengembalikan 0 untuk format yang tidak dapat dibaca (mis. "1.2.3").
  if (value === 0 && /[1-9]/.test(text)) return { value: 0, error: HONOR_ERROR }
  return { value: Math.round(value), error: null }
}

function mapHeaderRow(row: readonly RawCell[] | undefined): Map<ImportField, number> {
  const map = new Map<ImportField, number>()
  if (!row) return map
  for (let column = 0; column < row.length; column += 1) {
    const cell = row[column]
    if (typeof cell !== "string") continue
    const field = importFieldForHeader(cell)
    if (field && !map.has(field)) map.set(field, column)
  }
  return map
}

/**
 * Baca dan validasi file Excel (.xlsx) untuk impor bahan ajar.
 * Sheet dipilih dari sheet pertama yang baris pertamanya memuat kolom "Judul".
 * Similarity kosong dihitung otomatis terhadap data yang ada + baris valid sebelumnya.
 */
export async function parseImportFile(
  file: File,
  existingRecords: readonly BahanAjar[],
): Promise<ImportParseResult> {
  const name = file.name || ""
  if (!name.toLowerCase().endsWith(".xlsx")) {
    return failure(
      'Format file tidak didukung. Gunakan file Excel ".xlsx" (bukan .xls, .csv, atau lainnya). Buka file di Excel lalu pilih Save As > Excel Workbook (*.xlsx).',
    )
  }
  if (file.size === 0) {
    return failure("File kosong (0 byte). Pilih file .xlsx yang sudah berisi data.")
  }
  if (file.size > MAX_IMPORT_FILE_BYTES) {
    return failure(
      `Ukuran file ${formatBytes(file.size)} melebihi batas ${formatBytes(MAX_IMPORT_FILE_BYTES)} per impor.`,
    )
  }

  let sheets: { sheet: string; data: Row[] }[]
  try {
    sheets = await readXlsxFile(file)
  } catch {
    return failure(
      'File tidak dapat dibaca sebagai Excel ".xlsx". Pastikan file tidak rusak atau terenkripsi kata sandi, lalu simpan ulang sebagai Excel Workbook (*.xlsx).',
    )
  }
  if (!Array.isArray(sheets) || sheets.length === 0) {
    return failure("File Excel tidak memiliki sheet data.")
  }

  let chosen: {
    sheetName: string
    data: Row[]
    mapping: Map<ImportField, number>
  } | null = null
  for (const sheet of sheets) {
    const data = Array.isArray(sheet.data) ? sheet.data : []
    const mapping = mapHeaderRow(data[0])
    if (mapping.has("judul")) {
      chosen = { sheetName: sheet.sheet, data, mapping }
      break
    }
  }
  if (!chosen) {
    return failure(
      'Baris pertama (header) tidak memiliki kolom "Judul". Pastikan baris pertama berisi nama kolom sesuai template dan data dimulai dari baris ke-2.',
    )
  }

  const missing = IMPORT_REQUIRED_COLUMNS.filter(
    (column) => !chosen.mapping.has(column.field),
  ).map((column) => column.header)
  if (missing.length > 0) {
    return failure(
      `Kolom wajib belum ada di baris header: ${missing.join(", ")}. Gunakan nama kolom sesuai template agar data dapat diimpor.`,
    )
  }

  const pending: { rowNumber: number; cells: readonly RawCell[] }[] = []
  for (let index = 1; index < chosen.data.length; index += 1) {
    const cells = chosen.data[index] ?? []
    if (cells.some((cell) => cellText(cell) !== "")) {
      pending.push({ rowNumber: index + 1, cells })
    }
  }
  if (pending.length === 0) {
    return failure(
      'Tidak ada baris data untuk diimpor. Isi data mulai baris ke-2 di sheet "Bahan Ajar", lalu unggah ulang file.',
    )
  }
  if (pending.length > MAX_IMPORT_ROW_COUNT) {
    return failure(
      `File berisi ${pending.length.toLocaleString("id-ID")} baris data, melebihi batas ${MAX_IMPORT_ROW_COUNT.toLocaleString("id-ID")} baris per impor. Bagi data ke beberapa file lalu impor satu per satu.`,
    )
  }

  const mapping = chosen.mapping
  const entries: TitleEntry[] = existingRecords
    .filter((record) => record.JUDUL.trim().length > 0)
    .map((record, index) => ({ id: record.ID || `existing-${index}`, title: record.JUDUL }))

  const rows: ImportRow[] = []
  for (const item of pending) {
    const cellOf = (field: ImportField): RawCell => {
      const column = mapping.get(field)
      if (column === undefined) return null
      return item.cells[column] ?? null
    }
    const errors: string[] = []

    const judul = cellText(cellOf("judul"))
    if (!judul) errors.push("Judul wajib diisi.")

    const jenisRaw = cellText(cellOf("jenis")).replace(/\s+/g, " ")
    const jenis = matchOption(jenisRaw, JENIS_OPTIONS)
    if (!jenisRaw) errors.push("Jenis Bahan Ajar wajib diisi.")
    else if (!jenis) {
      errors.push(
        `Jenis Bahan Ajar "${excerpt(jenisRaw)}" tidak dikenali. Pilihan: ${JENIS_OPTIONS.join(", ")}.`,
      )
    }

    const prodiRaw = cellText(cellOf("prodi")).replace(/\s+/g, " ")
    const prodi = matchOption(prodiRaw, PRODI_OPTIONS)
    if (!prodiRaw) errors.push("Prodi wajib diisi.")
    else if (!prodi) {
      errors.push(
        `Prodi "${excerpt(prodiRaw)}" tidak dikenali. Pilihan: ${PRODI_OPTIONS.join(", ")}.`,
      )
    }

    const progressRaw = cellText(cellOf("progress")).replace(/\s+/g, " ")
    const progress = matchOption(progressRaw, PROGRESS_OPTIONS)
    if (!progressRaw) errors.push("Progress Penulisan wajib diisi.")
    else if (!progress) {
      errors.push(
        `Progress Penulisan "${excerpt(progressRaw)}" tidak dikenali. Pilihan: ${PROGRESS_OPTIONS.join(", ")}.`,
      )
    }

    const ndRaw = cellText(cellOf("nd")).replace(/\s+/g, " ")
    const nd = matchOption(ndRaw, ND_OPTIONS)
    if (!ndRaw) errors.push("ND ke KEU wajib diisi.")
    else if (!nd) {
      errors.push(
        `ND ke KEU "${excerpt(ndRaw)}" tidak dikenali. Pilihan: ${ND_OPTIONS.join(", ")}.`,
      )
    }

    const similarityResult = parseSimilarityCell(cellOf("similarity"), judul, entries)
    if (similarityResult.error) errors.push(similarityResult.error)

    const honorResult = parseHonorCell(cellOf("honor"))
    if (honorResult.error) errors.push(honorResult.error)

    const terbit = cellText(cellOf("terbit"))
    const timEksternal = cellText(cellOf("timEksternal"))
    const timPenyusun = cellText(cellOf("timPenyusun"))
    const catatan = cellText(cellOf("catatan"))

    const sk: SkItem[] = []
    for (let slot = 1; slot <= SK_SLOT_COUNT; slot += 1) {
      const year = cellText(cellOf(`tahunSk${slot}` as ImportField))
      const url = cellText(cellOf(`tautanSk${slot}` as ImportField))
      if (year || url) sk.push({ year, url })
    }

    const valid = errors.length === 0
    const payload: BahanAjarPayload | null = valid
      ? {
          JUDUL: judul,
          SIMILARITY: similarityResult.value,
          JENIS_BAHAN_AJAR: jenis!,
          PROGRESS_PENULISAN: progress!,
          ND_KE_KEU: nd!,
          SUDAH_TERBIT: terbit,
          TIM_EKSTERNAL_BPPK: timEksternal,
          TOTAL_HONOR: honorResult.value,
          PRODI: prodi!,
          DAFTAR_SK: sk,
          CATATAN: catatan,
          TIM_PENYUSUN: timPenyusun,
        }
      : null

    rows.push({
      rowNumber: item.rowNumber,
      judul,
      jenis: jenis ?? jenisRaw,
      prodi: prodi ?? prodiRaw,
      progress: progress ?? progressRaw,
      nd: nd ?? ndRaw,
      similarity: similarityResult.value,
      similarityAuto: similarityResult.auto,
      honor: honorResult.value,
      terbit,
      skCount: sk.length,
      payload,
      errors,
    })

    // Judul dari baris valid sebelumnya ikut menjadi pembanding similarity otomatis.
    if (valid) entries.push({ id: `import-row-${item.rowNumber}`, title: judul })
  }

  return { rows, fatalError: null, sheetName: chosen.sheetName }
}
