import { dedupeNames, parseStoredNameList } from "./names"
import type {
  BahanAjar,
  Checklist,
  ChecklistItemState,
  ChecklistItemStatus,
  ChecklistPayload,
} from "./types"

/** Judul lembar sesuai template "Lembar Checklist.docx". */
export const CHECKLIST_TITLE =
  "Lembar Checklist Kelengkapan Buku Ajar, Modul Ajar, dan Diktat"

export interface ChecklistTemplateItem {
  /** Kunci stabil untuk disimpan, mis. "A1".."C7". */
  key: string
  /** Nomor urut global 1..24. */
  number: number
  label: string
}

export interface ChecklistTemplateSection {
  code: "A" | "B" | "C"
  title: string
  items: ChecklistTemplateItem[]
}

/** Isi template lembar checklist (teks mengikuti dokumen sumber). */
function buildSections(): ChecklistTemplateSection[] {
  const defs: { code: "A" | "B" | "C"; title: string; labels: string[] }[] = [
    {
      code: "A",
      title: "Sistematika Buku Ajar/Modul Ajar/Diktat",
      labels: [
        "Cover Dalam",
        "Kata Pengantar",
        "Daftar Isi",
        "Daftar Tabel (jika ada)",
        "Daftar Gambar/Grafik (jika ada)",
        "Daftar Lampiran (jika ada)",
        "Bab",
        "Glosarium (opsional)",
        "Daftar Pustaka",
        "Lampiran (termasuk RPS)",
        "Biodata Penulis",
      ],
    },
    {
      code: "B",
      title: "Format Penyusunan Buku Ajar/Modul Ajar/Diktat",
      labels: [
        "Jumlah halaman minimal 90 halaman, tidak termasuk Prakata, Daftar Isi, dan Lampiran.",
        "Ukuran kertas B5",
        "Marjin sebagai berikut: atas 3 cm, bawah 2 cm, kiri 3 cm, kanan 2 cm.",
        "Jenis huruf Arial, Georgia, Cambria, Calibri ukuran 11. Format judul tiap bab menggunakan font 15 atau 16. Adapun aturan standar untuk sub bab, yaitu menggunakan font 13 atau 14.",
        "Jarak baris 1,5 spasi",
        "Penomoran halaman menggunakan nomor Arab dan diletakkan di bawah.",
      ],
    },
    {
      code: "C",
      title: "Uraian Isi Bab",
      labels: [
        "Judul Bab",
        "Tujuan Pembelajaran",
        "Uraian Subbab",
        "Ringkasan",
        "Latihan/Penugasan",
        "Rambu-rambu Menyelesaikan Latihan/Penugasan",
        "Penggunaan bahasa baku, universal, jelas, sederhana, komunikatif, dan mudah dipahami",
      ],
    },
  ]

  let number = 0
  return defs.map((def) => ({
    code: def.code,
    title: def.title,
    items: def.labels.map((label, index) => {
      number += 1
      return { key: `${def.code}${index + 1}`, number, label }
    }),
  }))
}

export const CHECKLIST_SECTIONS: readonly ChecklistTemplateSection[] = buildSections()
export const CHECKLIST_ITEMS: readonly ChecklistTemplateItem[] =
  CHECKLIST_SECTIONS.flatMap((section) => section.items)
export const CHECKLIST_ITEM_COUNT = CHECKLIST_ITEMS.length

/** Semua butir dalam keadaan belum dicek. */
export function emptyChecklistItems(): Record<string, ChecklistItemState> {
  const out: Record<string, ChecklistItemState> = {}
  for (const item of CHECKLIST_ITEMS) out[item.key] = { status: "", komentar: "" }
  return out
}

export function cloneChecklistItems(
  items: Record<string, ChecklistItemState>,
): Record<string, ChecklistItemState> {
  const out = emptyChecklistItems()
  for (const item of CHECKLIST_ITEMS) {
    const source = items[item.key]
    if (source) out[item.key] = { status: source.status, komentar: source.komentar }
  }
  return out
}

function normalizedKey(key: string): string {
  return key.toUpperCase().replace(/[^A-Z0-9]/g, "")
}

function textOf(value: unknown): string {
  if (value === null || value === undefined) return ""
  if (typeof value === "string") return value
  if (typeof value === "number" || typeof value === "boolean") return String(value)
  return ""
}

function normalizeStatus(value: unknown): ChecklistItemStatus {
  if (typeof value !== "string") return ""
  const key = value.trim().toLowerCase()
  if (key === "ada") return "ada"
  if (key === "tidak" || key === "tidak ada") return "tidak"
  return ""
}

function parseItemsRaw(raw: unknown): unknown {
  let value = raw
  for (let depth = 0; depth < 3 && typeof value === "string"; depth += 1) {
    const trimmed = value.trim()
    if (!trimmed) return null
    try {
      value = JSON.parse(trimmed)
    } catch {
      return null
    }
  }
  return value
}

/**
 * Normalisasi ITEMS dari server (string JSON / object) menjadi state lengkap
 * untuk seluruh 24 butir. Data rusak atau tidak dikenal diabaikan dengan aman.
 */
export function normalizeChecklistItems(raw: unknown): Record<string, ChecklistItemState> {
  const out = emptyChecklistItems()
  const source = parseItemsRaw(raw)
  if (!source || typeof source !== "object" || Array.isArray(source)) return out

  const entries = source as Record<string, unknown>
  for (const item of CHECKLIST_ITEMS) {
    const entry = entries[item.key]
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue
    const obj = entry as Record<string, unknown>
    const status = normalizeStatus(obj.status ?? obj.STATUS ?? obj.Status)
    const komentar = (
      typeof obj.komentar === "string"
        ? obj.komentar
        : typeof obj.KOMENTAR === "string"
          ? obj.KOMENTAR
          : ""
    ).trim()
    out[item.key] = { status, komentar }
  }
  return out
}

/** Ubah record mentah dari sheet Checklist menjadi bentuk yang aman untuk UI. */
export function hydrateChecklist(raw: unknown): Checklist {
  const source =
    raw !== null && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {}
  const map = new Map<string, unknown>()
  for (const [key, value] of Object.entries(source)) map.set(normalizedKey(key), value)

  const pick = (...keys: string[]): string => {
    for (const key of keys) {
      const value = map.get(normalizedKey(key))
      if (value !== undefined && value !== null) return textOf(value)
    }
    return ""
  }

  return {
    ID: pick("ID"),
    ID_BAHAN_AJAR: pick("ID_BAHAN_AJAR"),
    MATA_KULIAH: pick("MATA_KULIAH"),
    JUDUL: pick("JUDUL"),
    NAMA_PENULIS: parseStoredNameList(map.get(normalizedKey("NAMA_PENULIS"))),
    REVIEWER_KEILMUAN: parseStoredNameList(map.get(normalizedKey("REVIEWER_KEILMUAN"))),
    EDITOR: parseStoredNameList(map.get(normalizedKey("EDITOR"))),
    EDITOR_TATA_LETAK: parseStoredNameList(map.get(normalizedKey("EDITOR_TATA_LETAK"))),
    ITEMS: normalizeChecklistItems(map.get(normalizedKey("ITEMS"))),
    CREATED_AT: pick("CREATED_AT"),
    UPDATED_AT: pick("UPDATED_AT"),
  }
}

export interface ChecklistProgress {
  total: number
  checked: number
  ada: number
  tidak: number
  unchecked: number
  percent: number
}

export function checklistProgress(
  items: Record<string, ChecklistItemState>,
): ChecklistProgress {
  let ada = 0
  let tidak = 0
  for (const item of CHECKLIST_ITEMS) {
    const status = items[item.key]?.status
    if (status === "ada") ada += 1
    else if (status === "tidak") tidak += 1
  }
  const total = CHECKLIST_ITEM_COUNT
  const checked = ada + tidak
  return {
    total,
    checked,
    ada,
    tidak,
    unchecked: total - checked,
    percent: total > 0 ? Math.round((checked / total) * 100) : 0,
  }
}

/** Ringkasan progres untuk satu bagian (A/B/C). */
export function sectionProgress(
  section: ChecklistTemplateSection,
  items: Record<string, ChecklistItemState>,
): { checked: number; total: number } {
  let checked = 0
  for (const item of section.items) {
    const status = items[item.key]?.status
    if (status === "ada" || status === "tidak") checked += 1
  }
  return { checked, total: section.items.length }
}

/**
 * Payload checklist baru: hanya judul yang terisi otomatis dari data Bahan Ajar.
 * Keempat kolom nama sengaja kosong — pengguna memilih sendiri dari tim bahan ajar
 * (tidak semua nama tim ditampilkan sebagai pilihan terpilih).
 */
export function checklistPayloadFromRecord(record: BahanAjar): ChecklistPayload {
  return {
    ID_BAHAN_AJAR: record.ID,
    MATA_KULIAH: "",
    JUDUL: record.JUDUL,
    NAMA_PENULIS: [],
    REVIEWER_KEILMUAN: [],
    EDITOR: [],
    EDITOR_TATA_LETAK: [],
    ITEMS: emptyChecklistItems(),
  }
}

/** Payload untuk mengedit checklist yang sudah ada. */
export function toChecklistPayload(checklist: Checklist): ChecklistPayload {
  return {
    ID_BAHAN_AJAR: checklist.ID_BAHAN_AJAR,
    MATA_KULIAH: checklist.MATA_KULIAH,
    JUDUL: checklist.JUDUL,
    NAMA_PENULIS: dedupeNames(checklist.NAMA_PENULIS),
    REVIEWER_KEILMUAN: dedupeNames(checklist.REVIEWER_KEILMUAN),
    EDITOR: dedupeNames(checklist.EDITOR),
    EDITOR_TATA_LETAK: dedupeNames(checklist.EDITOR_TATA_LETAK),
    ITEMS: cloneChecklistItems(checklist.ITEMS),
  }
}
