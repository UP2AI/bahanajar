import { JENIS_OPTIONS, ND_OPTIONS, PRODI_OPTIONS, PROGRESS_OPTIONS } from "./types"

/** Skema tunggal untuk template Excel, Petunjuk, dan parser impor (agar tidak saling menyimpang). */
export const IMPORT_TEMPLATE_FILENAME = "template-import-bahan-ajar.xlsx"
export const IMPORT_SHEET_NAME = "Bahan Ajar"
export const IMPORT_GUIDE_SHEET_NAME = "Petunjuk"
export const MAX_IMPORT_FILE_BYTES = 10 * 1024 * 1024
export const MAX_IMPORT_ROW_COUNT = 1000
export const MAX_IMPORT_HONOR = 999_999_999_999_999
export const SK_SLOT_COUNT = 3

export type ImportField =
  | "judul"
  | "jenis"
  | "prodi"
  | "progress"
  | "nd"
  | "terbit"
  | "similarity"
  | "honor"
  | "timEksternal"
  | "timPenyusun"
  | "catatan"
  | "tahunSk1"
  | "tautanSk1"
  | "tahunSk2"
  | "tautanSk2"
  | "tahunSk3"
  | "tautanSk3"

export interface ImportColumn {
  field: ImportField
  header: string
  required: boolean
  /** Lebar kolom template (satuan karakter Excel). */
  width: number
  /** Penjelasan singkat untuk sheet Petunjuk dan pesan galat. */
  hint: string
  /** Nama kolom alternatif yang tetap dikenali saat impor. */
  aliases?: readonly string[]
}

export const IMPORT_COLUMNS: readonly ImportColumn[] = [
  {
    field: "judul",
    header: "Judul",
    required: true,
    width: 46,
    hint: "Judul lengkap bahan ajar. Wajib diisi.",
    aliases: ["judul bahan ajar", "title"],
  },
  {
    field: "jenis",
    header: "Jenis Bahan Ajar",
    required: true,
    width: 21,
    hint: `Pilih salah satu: ${JENIS_OPTIONS.join(", ")}.`,
    aliases: ["jenis"],
  },
  {
    field: "prodi",
    header: "Prodi",
    required: true,
    width: 24,
    hint: `Pilih salah satu: ${PRODI_OPTIONS.join(", ")}.`,
    aliases: ["program studi"],
  },
  {
    field: "progress",
    header: "Progress Penulisan",
    required: true,
    width: 22,
    hint: `Pilih salah satu: ${PROGRESS_OPTIONS.join(", ")}.`,
    aliases: ["progress", "status penulisan"],
  },
  {
    field: "nd",
    header: "ND ke KEU",
    required: true,
    width: 16,
    hint: `Pilih salah satu: ${ND_OPTIONS.join(", ")}.`,
    aliases: ["nd", "nd keu"],
  },
  {
    field: "terbit",
    header: "Sudah Terbit",
    required: false,
    width: 28,
    hint: 'Teks bebas, mis. "Sudah terbit (ISBN 978-...)". Kosongkan bila belum terbit.',
    aliases: ["terbit", "status terbit"],
  },
  {
    field: "similarity",
    header: "Similarity",
    required: false,
    width: 12,
    hint: "Angka 0-100. Kosongkan agar dihitung otomatis dari judul (dibandingkan dengan data yang ada dan baris valid sebelumnya).",
    aliases: ["sim", "skor similarity", "skor kemiripan", "kemiripan"],
  },
  {
    field: "honor",
    header: "Total Honor",
    required: false,
    width: 17,
    hint: "Angka rupiah 0 atau lebih, mis. 3000000, 3.000.000, atau Rp 3.000.000. Kosongkan bila tanpa honor.",
    aliases: ["honor", "total honor rp", "honor rp"],
  },
  {
    field: "timEksternal",
    header: "Tim Eksternal BPPK",
    required: false,
    width: 28,
    hint: "Nama anggota tim eksternal BPPK (opsional).",
    aliases: ["tim eksternal"],
  },
  {
    field: "timPenyusun",
    header: "Tim Penyusun",
    required: false,
    width: 32,
    hint: "Nama penyusun; pisahkan dengan koma atau baris baru di dalam sel (opsional).",
    aliases: ["penyusun"],
  },
  {
    field: "catatan",
    header: "Catatan",
    required: false,
    width: 38,
    hint: "Catatan tambahan untuk bahan ajar (opsional).",
    aliases: ["keterangan"],
  },
  {
    field: "tahunSk1",
    header: "Tahun SK 1",
    required: false,
    width: 12,
    hint: "Tahun berkas SK pertama, mis. 2026 (opsional).",
    aliases: ["tahun sk1"],
  },
  {
    field: "tautanSk1",
    header: "Tautan SK 1",
    required: false,
    width: 34,
    hint: "Tautan berkas SK pertama, mis. https://drive.google.com/... (opsional).",
    aliases: ["tautan sk1", "link sk 1", "link sk1", "url sk 1", "url sk1"],
  },
  {
    field: "tahunSk2",
    header: "Tahun SK 2",
    required: false,
    width: 12,
    hint: "Tahun berkas SK kedua (opsional).",
    aliases: ["tahun sk2"],
  },
  {
    field: "tautanSk2",
    header: "Tautan SK 2",
    required: false,
    width: 34,
    hint: "Tautan berkas SK kedua (opsional).",
    aliases: ["tautan sk2", "link sk 2", "link sk2", "url sk 2", "url sk2"],
  },
  {
    field: "tahunSk3",
    header: "Tahun SK 3",
    required: false,
    width: 12,
    hint: "Tahun berkas SK ketiga (opsional).",
    aliases: ["tahun sk3"],
  },
  {
    field: "tautanSk3",
    header: "Tautan SK 3",
    required: false,
    width: 34,
    hint: "Tautan berkas SK ketiga (opsional).",
    aliases: ["tautan sk3", "link sk 3", "link sk3", "url sk 3", "url sk3"],
  },
]

export const IMPORT_REQUIRED_COLUMNS: readonly ImportColumn[] = IMPORT_COLUMNS.filter(
  (column) => column.required,
)

export const IMPORT_COLUMN_BY_FIELD: ReadonlyMap<ImportField, ImportColumn> = new Map(
  IMPORT_COLUMNS.map((column) => [column.field, column]),
)

export const IMPORT_OPTION_GROUPS: readonly { label: string; options: readonly string[] }[] = [
  { label: "Jenis Bahan Ajar", options: JENIS_OPTIONS },
  { label: "Prodi", options: PRODI_OPTIONS },
  { label: "Progress Penulisan", options: PROGRESS_OPTIONS },
  { label: "ND ke KEU", options: ND_OPTIONS },
]

/** Kunci pembanding nama kolom: huruf kecil, tanpa aksen/tanda baca, spasi dirapikan. */
export function normalizeHeaderKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

const HEADER_LOOKUP: ReadonlyMap<string, ImportField> = (() => {
  const map = new Map<string, ImportField>()
  for (const column of IMPORT_COLUMNS) {
    for (const name of [column.header, ...(column.aliases ?? [])]) {
      const key = normalizeHeaderKey(name)
      if (key && !map.has(key)) map.set(key, column.field)
    }
  }
  return map
})()

/** Cocokkan teks sel header dengan kolom impor yang dikenal (tanpa peka huruf besar/kecil). */
export function importFieldForHeader(value: string): ImportField | undefined {
  return HEADER_LOOKUP.get(normalizeHeaderKey(value))
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 MB"
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  const mb = bytes / (1024 * 1024)
  return `${mb.toLocaleString("id-ID", { maximumFractionDigits: 1 })} MB`
}
