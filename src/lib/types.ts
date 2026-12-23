export const PRODI_OPTIONS = [
  "ASP",
  "MAP",
  "MKN",
  "Akuntansi",
  "Pajak",
  "Bea dan Cukai",
  "Penilai/PBB",
  "Manajemen Aset",
  "Kebendaharaan Negara",
] as const

export const JENIS_OPTIONS = [
  "Buku Ajar",
  "Modul Praktikum",
  "Buku Referensi",
  "Modul Ajar",
  "Diktat",
  "Monograf",
  "Bahan Ajar",
  "Lainnya",
] as const

export const PROGRESS_OPTIONS = [
  "Usulan Baru",
  "Proses Pengerjaan",
  "Revisi",
  "Draft",
  "Selesai",
  "Drop",
] as const

export const ND_OPTIONS = ["Belum", "Dalam Proses", "Kirim", "Tanpa Honor"] as const

/** Ambang batas kemiripan judul yang dianggap perlu ditinjau (dalam persen). */
export const SIMILARITY_THRESHOLD = 40

export interface HistoryEntry {
  date: string
  action: string
  details: string
}

export interface SkItem {
  year: string
  url: string
}

/** Bentuk record yang sudah dinormalisasi untuk kebutuhan tampilan. */
export interface BahanAjar {
  ID: string
  JUDUL: string
  SIMILARITY: number
  JENIS_BAHAN_AJAR: string
  PROGRESS_PENULISAN: string
  ND_KE_KEU: string
  SUDAH_TERBIT: string
  PERSENTASE_PENYELESAIAN: number
  TIM_EKSTERNAL_BPPK: string
  TOTAL_HONOR: number
  PRODI: string
  DAFTAR_SK: string
  HISTORY: HistoryEntry[]
  HISTORY_RAW: string
  CATATAN: string
  TIM_PENYUSUN: string
  CREATED_AT: string
  UPDATED_AT: string
  /** Hanya terisi untuk data arsip (kolom DELETED_AT di sheet obselete). */
  DELETED_AT: string
}

/** Bentuk record yang dikirim ke Apps Script. Urutan kunci dipertahankan. */
export interface BahanAjarPayload {
  JUDUL: string
  SIMILARITY: number
  JENIS_BAHAN_AJAR: string
  PROGRESS_PENULISAN: string
  ND_KE_KEU: string
  SUDAH_TERBIT: string
  TIM_EKSTERNAL_BPPK: string
  TOTAL_HONOR: number
  PRODI: string
  DAFTAR_SK: SkItem[]
  CATATAN: string
  TIM_PENYUSUN: string
}

export type ViewId = "records" | "monitoring" | "add" | "archive" | "admin" | "settings"

/** Status satu butir checklist kelengkapan: belum dicek, Ada, atau Tidak Ada. */
export type ChecklistItemStatus = "" | "ada" | "tidak"

export interface ChecklistItemState {
  status: ChecklistItemStatus
  komentar: string
}

/** Checklist kelengkapan untuk satu bahan ajar (sheet "Checklist"). */
export interface Checklist {
  ID: string
  ID_BAHAN_AJAR: string
  MATA_KULIAH: string
  JUDUL: string
  /** Keempat kolom nama berisi daftar orang dari tim bahan ajar (boleh lebih dari satu). */
  NAMA_PENULIS: string[]
  REVIEWER_KEILMUAN: string[]
  EDITOR: string[]
  EDITOR_TATA_LETAK: string[]
  /** Kunci butir "A1".."C7" → status + komentar. */
  ITEMS: Record<string, ChecklistItemState>
  CREATED_AT: string
  UPDATED_AT: string
}

/** Bentuk checklist yang dikirim ke Apps Script. Urutan kunci dipertahankan. */
export interface ChecklistPayload {
  ID_BAHAN_AJAR: string
  MATA_KULIAH: string
  JUDUL: string
  NAMA_PENULIS: string[]
  REVIEWER_KEILMUAN: string[]
  EDITOR: string[]
  EDITOR_TATA_LETAK: string[]
  ITEMS: Record<string, ChecklistItemState>
}

/** Peran penerima honor; menentukan tarif awal dari referensi (tidak dicetak). */
export type HonorRole = "penulis" | "reviewer" | "editor" | "editor_tata_letak"

/**
 * Satu penerima dalam daftar honor. Nilai turunan (jumlah bruto, potongan PPh,
 * jumlah dibayarkan) selalu dihitung ulang dari Jam, Tarif, dan Golongan.
 */
export interface HonorRow {
  /** Kunci lokal untuk React; ikut tersimpan di JSON baris. */
  id: string
  nama: string
  peran: HonorRole
  jabatan: string
  /** Kode golongan PNS ("II/a".."IV/e"), "non_pns", atau "" bila belum dipilih. */
  golongan: string
  npwpNik: string
  jam: string
  tarif: number
  bank: string
  noRekening: string
}

/** Daftar honor untuk satu bahan ajar (sheet "Honor"). */
export interface Honor {
  ID: string
  ID_BAHAN_AJAR: string
  JUDUL: string
  /** Tanggal daftar berformat YYYY-MM-DD (boleh tanggal mundur). */
  TANGGAL: string
  /** Teks setelah label "Daftar:" pada lembar cetak. */
  URAIAN: string
  ROWS: HonorRow[]
  CREATED_AT: string
  UPDATED_AT: string
}

export interface HonorPayload {
  ID_BAHAN_AJAR: string
  JUDUL: string
  TANGGAL: string
  URAIAN: string
  ROWS: HonorRow[]
}

/** Referensi honor di Pengaturan (sheet "Referensi", disimpan sebagai objek JSON). */
export interface HonorReference {
  tarifPenulis: number
  tarifReviewer: number
  tarifEditor: number
  tarifEditorTataLetak: number
  bendaharaNama: string
  bendaharaNip: string
  ppkNama: string
  ppkNip: string
  atasanNama: string
  atasanNip: string
  pembuatNama: string
  pembuatNip: string
}
