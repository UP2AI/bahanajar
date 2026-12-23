import type {
  BahanAjar,
  Honor,
  HonorPayload,
  HonorReference,
  HonorRole,
  HonorRow,
} from "./types"

/** Uraian bawaan setelah label "Daftar:" pada lembar honor (bisa diubah di form). */
export const HONOR_URAIAN_DEFAULT =
  "Honorarium Penulis Bahan Ajar Berdasarkan Surat Keputusan Direktur Nomor KEP-36/PKN/2026 dan berdasarkan PMK nomor 32 Tahun 2025 tentang Standar Biaya Masukan Tahun Anggaran 2026"

export const HONOR_KOTA = "Tangerang Selatan"

export const HONOR_INSTANSI = [
  "KEMENTERIAN KEUANGAN REPUBLIK INDONESIA",
  "BADAN PENDIDIKAN DAN PELATIHAN KEUANGAN",
  "POLITEKNIK KEUANGAN NEGARA STAN",
] as const

type HonorTariffKey =
  | "tarifPenulis"
  | "tarifReviewer"
  | "tarifEditor"
  | "tarifEditorTataLetak"

export interface HonorRoleOption {
  value: HonorRole
  label: string
  referenceKey: HonorTariffKey
}

/** Peran penerima honor; tarif awal diambil dari referensi sesuai peran. */
export const HONOR_ROLE_OPTIONS: readonly HonorRoleOption[] = [
  { value: "penulis", label: "Penulis", referenceKey: "tarifPenulis" },
  { value: "reviewer", label: "Reviewer Keilmuan", referenceKey: "tarifReviewer" },
  { value: "editor", label: "Editor", referenceKey: "tarifEditor" },
  {
    value: "editor_tata_letak",
    label: "Editor Tata Letak",
    referenceKey: "tarifEditorTataLetak",
  },
]

export interface HonorGolonganOption {
  /** Nilai yang disimpan, mis. "III/b" atau "non_pns". */
  value: string
  /** Kode golongan untuk dicetak, mis. "III/b" (kosong untuk Non PNS). */
  kode: string
  /** Nama pangkat, mis. "Penata Muda Tingkat I". */
  pangkat: string
  /** Tarif potongan PPh 21 (0, 0.05, atau 0.15). */
  pphRate: number
}

export interface HonorGolonganGroup {
  id: string
  label: string
  options: HonorGolonganOption[]
}

/**
 * Daftar Pangkat dan Golongan PNS dari Pengatur Muda / II/a sampai
 * Pembina Utama / IV/e, ditambah Non PNS/Swasta/Umum.
 */
export const HONOR_GOLONGAN_GROUPS: readonly HonorGolonganGroup[] = [
  {
    id: "gol-ii",
    label: "Golongan II (PPh 0%)",
    options: [
      { value: "II/a", kode: "II/a", pangkat: "Pengatur Muda", pphRate: 0 },
      {
        value: "II/b",
        kode: "II/b",
        pangkat: "Pengatur Muda Tingkat I",
        pphRate: 0,
      },
      { value: "II/c", kode: "II/c", pangkat: "Pengatur", pphRate: 0 },
      { value: "II/d", kode: "II/d", pangkat: "Pengatur Tingkat I", pphRate: 0 },
    ],
  },
  {
    id: "gol-iii",
    label: "Golongan III (PPh 5%)",
    options: [
      { value: "III/a", kode: "III/a", pangkat: "Penata Muda", pphRate: 0.05 },
      {
        value: "III/b",
        kode: "III/b",
        pangkat: "Penata Muda Tingkat I",
        pphRate: 0.05,
      },
      { value: "III/c", kode: "III/c", pangkat: "Penata", pphRate: 0.05 },
      {
        value: "III/d",
        kode: "III/d",
        pangkat: "Penata Tingkat I",
        pphRate: 0.05,
      },
    ],
  },
  {
    id: "gol-iv",
    label: "Golongan IV (PPh 15%)",
    options: [
      { value: "IV/a", kode: "IV/a", pangkat: "Pembina", pphRate: 0.15 },
      {
        value: "IV/b",
        kode: "IV/b",
        pangkat: "Pembina Tingkat I",
        pphRate: 0.15,
      },
      {
        value: "IV/c",
        kode: "IV/c",
        pangkat: "Pembina Utama Muda",
        pphRate: 0.15,
      },
      {
        value: "IV/d",
        kode: "IV/d",
        pangkat: "Pembina Utama Madya",
        pphRate: 0.15,
      },
      { value: "IV/e", kode: "IV/e", pangkat: "Pembina Utama", pphRate: 0.15 },
    ],
  },
  {
    id: "non-pns",
    label: "Non PNS / Swasta / Umum (PPh 5%)",
    options: [
      {
        value: "non_pns",
        kode: "",
        pangkat: "Non PNS/Swasta/Umum",
        pphRate: 0.05,
      },
    ],
  },
]

export const HONOR_GOLONGAN_OPTIONS: readonly HonorGolonganOption[] =
  HONOR_GOLONGAN_GROUPS.flatMap((group) => group.options)

export const HONOR_URAIAN_MAX = 600

/** Nilai bawaan referensi honor; dipakai bila sheet Referensi masih kosong. */
export const DEFAULT_HONOR_REFERENCE: HonorReference = {
  tarifPenulis: 3_500_000,
  tarifReviewer: 1_000_000,
  tarifEditor: 500_000,
  tarifEditorTataLetak: 500_000,
  bendaharaNama: "",
  bendaharaNip: "",
  ppkNama: "",
  ppkNip: "",
  atasanNama: "",
  atasanNip: "",
  pembuatNama: "",
  pembuatNip: "",
}

export interface HonorSignatoryDef {
  id: "bendahara" | "ppk" | "atasan" | "pembuat"
  awalan: string
  jabatan: string
  namaKey: "bendaharaNama" | "ppkNama" | "atasanNama" | "pembuatNama"
  nipKey: "bendaharaNip" | "ppkNip" | "atasanNip" | "pembuatNip"
}

/** Urutan empat kolom tanda tangan pada lembar cetak. */
export const HONOR_SIGNATORIES: readonly HonorSignatoryDef[] = [
  {
    id: "bendahara",
    awalan: "Lunas dibayarkan",
    jabatan: "Bendahara Pengeluaran",
    namaKey: "bendaharaNama",
    nipKey: "bendaharaNip",
  },
  {
    id: "ppk",
    awalan: "Menyetujui,",
    jabatan: "Pejabat Pembuat Komitmen",
    namaKey: "ppkNama",
    nipKey: "ppkNip",
  },
  {
    id: "atasan",
    awalan: "Mengetahui,",
    jabatan: "Atasan Pembuat Daftar",
    namaKey: "atasanNama",
    nipKey: "atasanNip",
  },
  {
    id: "pembuat",
    awalan: "",
    jabatan: "Pembuat Daftar",
    namaKey: "pembuatNama",
    nipKey: "pembuatNip",
  },
]

const BULAN_INDONESIA = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const

/** Tanggal hari ini menurut zona waktu perangkat, format YYYY-MM-DD. */
export function todayIsoDate(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const day = String(now.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function isoDateParts(value: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim())
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  const date = new Date(year, month - 1, day)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }
  return { year, month, day }
}

export function isValidIsoDate(value: string): boolean {
  return isoDateParts(value) !== null
}

/** "2026-12-03" -> "3 Desember 2026"; nilai tidak valid ditampilkan "-". */
export function formatTanggalIndonesia(value: string): string {
  const parts = isoDateParts(value)
  if (!parts) return value.trim() ? value.trim() : "-"
  return `${parts.day} ${BULAN_INDONESIA[parts.month - 1]} ${parts.year}`
}

function normalizeKey(key: string): string {
  return key.toUpperCase().replace(/[^A-Z0-9]/g, "")
}

function textOf(value: unknown): string {
  if (value === null || value === undefined) return ""
  if (typeof value === "string") return value
  if (typeof value === "number" || typeof value === "boolean") return String(value)
  return ""
}

function parseNumberish(value: unknown): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0
  if (typeof value !== "string") return 0
  const cleaned = value.trim().replace(/^Rp\.?\s*/i, "")
  if (!cleaned) return 0
  // Terima "3.500.000", "3500000", atau "3500000,5".
  const normalized = cleaned.replace(/\./g, "").replace(",", ".")
  const parsed = Number(normalized.replace(/[^\d.-]/g, ""))
  return Number.isFinite(parsed) ? parsed : 0
}

export function normalizeHonorRole(value: unknown): HonorRole {
  const key = textOf(value).trim().toLowerCase()
  const found = HONOR_ROLE_OPTIONS.find((option) => option.value === key)
  return found ? found.value : "penulis"
}

export function honorRoleLabel(role: HonorRole | string): string {
  return HONOR_ROLE_OPTIONS.find((option) => option.value === role)?.label ?? "Penulis"
}

/** Tarif awal untuk sebuah peran berdasarkan referensi. */
export function honorReferenceTariff(
  reference: HonorReference,
  role: HonorRole,
): number {
  const option = HONOR_ROLE_OPTIONS.find((item) => item.value === role)
  if (!option) return reference.tarifPenulis
  return Math.max(0, Math.round(reference[option.referenceKey]))
}

function findGolongan(value: string): HonorGolonganOption | undefined {
  const key = value.trim().toLowerCase()
  if (!key) return undefined
  return HONOR_GOLONGAN_OPTIONS.find(
    (option) =>
      option.value.toLowerCase() === key || (option.kode && option.kode.toLowerCase() === key),
  )
}

/** Rapikan input golongan (kode, label lengkap, atau teks lama) ke nilai kanonik. */
export function normalizeHonorGolongan(value: unknown): string {
  const raw = textOf(value).trim()
  if (!raw || raw === "-") return ""
  const direct = findGolongan(raw)
  if (direct) return direct.value
  const lower = raw.toLowerCase()
  if (/non\s*pns|swasta|umum/.test(lower)) return "non_pns"
  const match = /\b(IV|III|II)\s*\/\s*([a-e])\b/i.exec(raw)
  if (match) {
    const candidate = `${match[1].toUpperCase()}/${match[2].toLowerCase()}`
    const found = findGolongan(candidate)
    if (found) return found.value
  }
  return raw
}

/** Tarif PPh sesuai golongan: Gol I/II 0%, Gol III 5%, Gol IV 15%, Non PNS 5%. */
export function pphRateForGolongan(value: string): number {
  const found = findGolongan(value)
  if (found) return found.pphRate
  const raw = value.trim()
  if (!raw) return 0
  if (/^iv\s*\//i.test(raw)) return 0.15
  if (/^iii\s*\//i.test(raw)) return 0.05
  if (/^(i|ii)\s*\//i.test(raw)) return 0
  if (/non\s*pns|swasta|umum/i.test(raw)) return 0.05
  return 0
}

export function pphPercentLabel(rate: number): string {
  return `${Math.round(rate * 100)}%`
}

/** Label golongan untuk tampilan/cetak: hanya kode, mis. "IV/a" (Non PNS tetap namanya). */
export function honorGolonganPrintLabel(value: string): string {
  const raw = value.trim()
  if (!raw) return "-"
  const found = findGolongan(raw)
  if (!found) return raw
  if (found.value === "non_pns") return found.pangkat
  return found.kode || found.pangkat
}

/** Label pilihan di form, mis. "III/b - Penata Muda Tingkat I". */
export function honorGolonganOptionLabel(option: HonorGolonganOption): string {
  return option.kode ? `${option.kode} - ${option.pangkat}` : option.pangkat
}

let localRowSeq = 0

export function makeHonorRowId(): string {
  localRowSeq += 1
  return `hr-${Date.now().toString(36)}-${localRowSeq.toString(36)}`
}

/** Baris penerima baru: nama masih kosong, tarif mengikuti peran (bawaan Penulis). */
export function newHonorRow(
  reference: HonorReference,
  role: HonorRole = "penulis",
): HonorRow {
  return {
    id: makeHonorRowId(),
    nama: "",
    peran: role,
    jabatan: "",
    golongan: "",
    npwpNik: "",
    jam: "",
    tarif: honorReferenceTariff(reference, role),
    bank: "",
    noRekening: "",
  }
}

export interface HonorRowCalc {
  tarif: number
  bruto: number
  pphRate: number
  pph: number
  dibayar: number
}

/**
 * Hitung jumlah bruto, potongan PPh, dan jumlah dibayarkan untuk satu baris.
 * Ketentuan pengguna: Jumlah Bruto = nilai Tarif (Jam hanya informasi yang
 * dicetak di kolom Jam dan tidak mengalikan tarif). PPh dihitung dari bruto
 * sesuai golongan, lalu Jumlah Dibayarkan = Jumlah Bruto - Pot PPh.
 */
export function hitungHonorRow(row: Pick<HonorRow, "tarif" | "golongan">): HonorRowCalc {
  const tarif = Number.isFinite(row.tarif) ? Math.max(0, Math.round(row.tarif)) : 0
  const bruto = tarif
  const pphRate = pphRateForGolongan(row.golongan)
  const pph = Math.round(bruto * pphRate)
  return { tarif, bruto, pphRate, pph, dibayar: bruto - pph }
}

export interface HonorTotals {
  penerima: number
  bruto: number
  pph: number
  dibayar: number
}

export function hitungHonorTotals(rows: readonly HonorRow[]): HonorTotals {
  let bruto = 0
  let pph = 0
  let dibayar = 0
  for (const row of rows) {
    const calc = hitungHonorRow(row)
    bruto += calc.bruto
    pph += calc.pph
    dibayar += calc.dibayar
  }
  return { penerima: rows.length, bruto, pph, dibayar }
}

const SATUAN = [
  "",
  "Satu",
  "Dua",
  "Tiga",
  "Empat",
  "Lima",
  "Enam",
  "Tujuh",
  "Delapan",
  "Sembilan",
  "Sepuluh",
  "Sebelas",
] as const

function bilang(n: number): string {
  if (n < 12) return SATUAN[n]
  if (n < 20) return `${bilang(n - 10)} Belas`
  if (n < 100) {
    return `${bilang(Math.floor(n / 10))} Puluh ${bilang(n % 10)}`.trim()
  }
  if (n < 200) return `Seratus ${bilang(n - 100)}`.trim()
  if (n < 1_000) {
    return `${bilang(Math.floor(n / 100))} Ratus ${bilang(n % 100)}`.trim()
  }
  if (n < 2_000) return `Seribu ${bilang(n - 1_000)}`.trim()
  if (n < 1_000_000) {
    return `${bilang(Math.floor(n / 1_000))} Ribu ${bilang(n % 1_000)}`.trim()
  }
  if (n < 1_000_000_000) {
    return `${bilang(Math.floor(n / 1_000_000))} Juta ${bilang(n % 1_000_000)}`.trim()
  }
  if (n < 1_000_000_000_000) {
    return `${bilang(Math.floor(n / 1_000_000_000))} Miliar ${bilang(n % 1_000_000_000)}`.trim()
  }
  if (n < 1_000_000_000_000_000) {
    return `${bilang(Math.floor(n / 1_000_000_000_000))} Triliun ${bilang(n % 1_000_000_000_000)}`.trim()
  }
  return ""
}

/** "Dua Juta Tiga Ratus Ribu Rupiah" untuk total jumlah dibayarkan. */
export function terbilangRupiah(value: number): string {
  if (!Number.isFinite(value)) return "Nol Rupiah"
  const rounded = Math.round(Math.abs(value))
  if (rounded === 0) return "Nol Rupiah"
  const words = bilang(rounded).replace(/\s+/g, " ").trim()
  const safeWords = words || "Nilai Tidak Terhitung"
  return `${value < 0 ? "Minus " : ""}${safeWords} Rupiah`
}

function parseJsonArray(raw: unknown): unknown[] {
  let value = raw
  for (let depth = 0; depth < 3 && typeof value === "string"; depth += 1) {
    const trimmed = value.trim()
    if (!trimmed) return []
    try {
      value = JSON.parse(trimmed)
    } catch {
      return []
    }
  }
  return Array.isArray(value) ? value : []
}

function hydrateHonorRow(
  raw: unknown,
  usedIds: Set<string>,
): HonorRow | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null
  const source = raw as Record<string, unknown>
  const map = new Map<string, unknown>()
  for (const [key, value] of Object.entries(source)) map.set(normalizeKey(key), value)
  const pick = (...keys: string[]): string => {
    for (const key of keys) {
      const value = map.get(normalizeKey(key))
      if (value !== undefined && value !== null) return textOf(value)
    }
    return ""
  }

  let id = pick("id").trim()
  if (!id || usedIds.has(id)) id = makeHonorRowId()
  usedIds.add(id)

  const tarifRaw = map.get(normalizeKey("tarif"))
  const tarif = Math.max(0, Math.round(parseNumberish(tarifRaw)))

  return {
    id,
    nama: pick("nama").replace(/\s+/g, " ").trim(),
    peran: normalizeHonorRole(pick("peran", "role")),
    jabatan: pick("jabatan").trim(),
    golongan: normalizeHonorGolongan(pick("golongan", "gol")),
    npwpNik: pick("npwpNik", "npwp_nik", "npwp", "nik").trim(),
    jam: pick("jam").trim(),
    tarif,
    bank: pick("bank").trim(),
    noRekening: pick("noRekening", "no_rekening", "rekening").trim(),
  }
}

export function hydrateHonorRows(raw: unknown): HonorRow[] {
  const usedIds = new Set<string>()
  const out: HonorRow[] = []
  for (const item of parseJsonArray(raw)) {
    const row = hydrateHonorRow(item, usedIds)
    if (row) out.push(row)
  }
  return out
}

/** Ubah record mentah dari sheet Honor menjadi bentuk aman untuk UI. */
export function hydrateHonor(raw: unknown): Honor {
  const source =
    raw !== null && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {}
  const map = new Map<string, unknown>()
  for (const [key, value] of Object.entries(source)) map.set(normalizeKey(key), value)
  const pick = (...keys: string[]): string => {
    for (const key of keys) {
      const value = map.get(normalizeKey(key))
      if (value !== undefined && value !== null) return textOf(value)
    }
    return ""
  }

  const tanggalRaw = pick("tanggal").trim()
  const tanggal = /^\d{4}-\d{2}-\d{2}/.test(tanggalRaw)
    ? tanggalRaw.slice(0, 10)
    : tanggalRaw

  return {
    ID: pick("ID"),
    ID_BAHAN_AJAR: pick("ID_BAHAN_AJAR"),
    JUDUL: pick("JUDUL"),
    TANGGAL: tanggal,
    URAIAN: pick("URAIAN"),
    ROWS: hydrateHonorRows(map.get(normalizeKey("ROWS"))),
    CREATED_AT: pick("CREATED_AT"),
    UPDATED_AT: pick("UPDATED_AT"),
  }
}

/** Gabungkan nilai referensi dari server dengan nilai bawaan. */
export function hydrateHonorReference(raw: unknown): HonorReference {
  const source =
    raw !== null && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {}
  const map = new Map<string, unknown>()
  for (const [key, value] of Object.entries(source)) map.set(normalizeKey(key), value)

  const str = (key: keyof HonorReference): string => {
    const value = map.get(normalizeKey(key))
    return typeof value === "string" ? value.trim() : textOf(value).trim()
  }
  const num = (key: keyof HonorReference, fallback: number): number => {
    const value = map.get(normalizeKey(key))
    if (value === undefined || value === null || value === "") return fallback
    const parsed = parseNumberish(value)
    return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : fallback
  }

  return {
    tarifPenulis: num("tarifPenulis", DEFAULT_HONOR_REFERENCE.tarifPenulis),
    tarifReviewer: num("tarifReviewer", DEFAULT_HONOR_REFERENCE.tarifReviewer),
    tarifEditor: num("tarifEditor", DEFAULT_HONOR_REFERENCE.tarifEditor),
    tarifEditorTataLetak: num(
      "tarifEditorTataLetak",
      DEFAULT_HONOR_REFERENCE.tarifEditorTataLetak,
    ),
    bendaharaNama: str("bendaharaNama"),
    bendaharaNip: str("bendaharaNip"),
    ppkNama: str("ppkNama"),
    ppkNip: str("ppkNip"),
    atasanNama: str("atasanNama"),
    atasanNip: str("atasanNip"),
    pembuatNama: str("pembuatNama"),
    pembuatNip: str("pembuatNip"),
  }
}

function cleanRow(row: HonorRow): HonorRow {
  return {
    id: row.id || makeHonorRowId(),
    nama: row.nama.replace(/\s+/g, " ").trim(),
    peran: normalizeHonorRole(row.peran),
    jabatan: row.jabatan.trim(),
    golongan: normalizeHonorGolongan(row.golongan),
    npwpNik: row.npwpNik.trim(),
    jam: row.jam.trim(),
    tarif: Number.isFinite(row.tarif) ? Math.max(0, Math.round(row.tarif)) : 0,
    bank: row.bank.trim(),
    noRekening: row.noRekening.trim(),
  }
}

export function cleanHonorRows(rows: readonly HonorRow[]): HonorRow[] {
  return rows.map(cleanRow)
}

/**
 * Nilai awal daftar honor baru: bahan ajar terpilih, tanggal hari ini, uraian
 * bawaan, dan satu baris penerima kosong (nama tidak dipilih otomatis).
 */
export function honorPayloadFromRecord(
  record: BahanAjar,
  reference: HonorReference,
): HonorPayload {
  return {
    ID_BAHAN_AJAR: record.ID,
    JUDUL: record.JUDUL,
    TANGGAL: todayIsoDate(),
    URAIAN: HONOR_URAIAN_DEFAULT,
    ROWS: [newHonorRow(reference)],
  }
}

/** Rapikan referensi honor: tarif dibulatkan >= 0, teks di-trim. */
export function normalizeHonorReference(input: HonorReference): HonorReference {
  const numeric = (value: unknown, fallback: number): number => {
    const parsed = typeof value === "number" ? value : parseNumberish(value)
    return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : fallback
  }
  const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "")
  return {
    tarifPenulis: numeric(input.tarifPenulis, DEFAULT_HONOR_REFERENCE.tarifPenulis),
    tarifReviewer: numeric(input.tarifReviewer, DEFAULT_HONOR_REFERENCE.tarifReviewer),
    tarifEditor: numeric(input.tarifEditor, DEFAULT_HONOR_REFERENCE.tarifEditor),
    tarifEditorTataLetak: numeric(
      input.tarifEditorTataLetak,
      DEFAULT_HONOR_REFERENCE.tarifEditorTataLetak,
    ),
    bendaharaNama: text(input.bendaharaNama),
    bendaharaNip: text(input.bendaharaNip),
    ppkNama: text(input.ppkNama),
    ppkNip: text(input.ppkNip),
    atasanNama: text(input.atasanNama),
    atasanNip: text(input.atasanNip),
    pembuatNama: text(input.pembuatNama),
    pembuatNip: text(input.pembuatNip),
  }
}

export function honorToPayload(honor: Honor): HonorPayload {
  return {
    ID_BAHAN_AJAR: honor.ID_BAHAN_AJAR,
    JUDUL: honor.JUDUL,
    TANGGAL: honor.TANGGAL,
    URAIAN: honor.URAIAN,
    ROWS: honor.ROWS.map((row) => ({ ...row })),
  }
}

/** Data siap simpan: rapikan teks, pastikan tanggal & uraian terisi dari form. */
export function normalizeHonorPayload(
  payload: HonorPayload,
  reference: HonorReference,
): HonorPayload {
  const rows = cleanHonorRows(payload.ROWS)
  return {
    ID_BAHAN_AJAR: payload.ID_BAHAN_AJAR,
    JUDUL: payload.JUDUL.replace(/\s+/g, " ").trim(),
    TANGGAL: payload.TANGGAL.trim(),
    URAIAN: payload.URAIAN.replace(/\s+/g, " ").trim() || HONOR_URAIAN_DEFAULT,
    ROWS: rows.length > 0 ? rows : [newHonorRow(reference)],
  }
}
