import { formatDateTime } from "./format"
import { parseSkItems } from "./normalize"
import type { BahanAjar } from "./types"

const COLUMNS: { header: string; value: (r: BahanAjar) => string | number }[] = [
  { header: "ID", value: (r) => r.ID },
  { header: "JUDUL", value: (r) => r.JUDUL },
  { header: "JENIS_BAHAN_AJAR", value: (r) => r.JENIS_BAHAN_AJAR },
  { header: "PRODI", value: (r) => r.PRODI },
  { header: "PROGRESS_PENULISAN", value: (r) => r.PROGRESS_PENULISAN },
  { header: "ND_KE_KEU", value: (r) => r.ND_KE_KEU },
  { header: "SUDAH_TERBIT", value: (r) => r.SUDAH_TERBIT },
  { header: "PERSENTASE_PENYELESAIAN", value: (r) => r.PERSENTASE_PENYELESAIAN },
  { header: "SIMILARITY", value: (r) => r.SIMILARITY },
  { header: "TOTAL_HONOR", value: (r) => r.TOTAL_HONOR },
  { header: "TIM_PENYUSUN", value: (r) => r.TIM_PENYUSUN },
  { header: "TIM_EKSTERNAL_BPPK", value: (r) => r.TIM_EKSTERNAL_BPPK },
  {
    header: "DAFTAR_SK",
    value: (r) =>
      parseSkItems(r.DAFTAR_SK)
        .map((sk) => `${sk.year ? `SK ${sk.year}: ` : ""}${sk.url}`)
        .join(" | "),
  },
  { header: "CATATAN", value: (r) => r.CATATAN },
  { header: "CREATED_AT", value: (r) => formatDateTime(r.CREATED_AT) },
  { header: "UPDATED_AT", value: (r) => formatDateTime(r.UPDATED_AT) },
]

function textCell(value: string): string {
  // Cegah formula injection saat dibuka di spreadsheet.
  let safe = value
  if (/^[=+\-@\t\r]/.test(safe)) safe = `'${safe}`
  if (/[";\r\n]/.test(safe)) return `"${safe.replace(/"/g, '""')}"`
  return safe
}

/** CSV dengan pemisah titik koma (sesuai Excel berlokal Indonesia). */
export function recordsToCsv(records: BahanAjar[]): string {
  const header = COLUMNS.map((c) => c.header).join(";")
  const lines = records.map((record) =>
    COLUMNS.map((c) => {
      const raw = c.value(record)
      return typeof raw === "number" ? String(raw) : textCell(String(raw ?? ""))
    }).join(";"),
  )
  return [header, ...lines].join("\r\n")
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.style.display = "none"
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
