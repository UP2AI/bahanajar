import writeXlsxFile, {
  type Cell,
  type CellObject,
  type FileContent,
  type Row,
  type Sheet,
} from "write-excel-file/browser"
import {
  IMPORT_COLUMNS,
  IMPORT_GUIDE_SHEET_NAME,
  IMPORT_OPTION_GROUPS,
  IMPORT_SHEET_NAME,
  IMPORT_TEMPLATE_FILENAME,
} from "./excel-schema"

const TEAL = "#003441"
const TEAL_SOFT = "#E0F0F5"
const BRASS = "#7A4A00"
const BRASS_SOFT = "#FFEEDA"
const BORDER = "#B8C8CE"
const INK = "#10262E"
const MUTED = "#3B4F57"

interface TextStyle {
  bold?: boolean
  italic?: boolean
  color?: string
  background?: string
  size?: number
  align?: "left" | "center" | "right"
  height?: number
  border?: boolean
}

function styledCell(value: string, style: TextStyle = {}): CellObject {
  const cell: CellObject = {
    value,
    type: String,
    wrap: true,
    alignVertical: "top",
    align: style.align ?? "left",
  }
  if (style.bold) cell.fontWeight = "bold"
  if (style.italic) cell.fontStyle = "italic"
  if (style.color) cell.textColor = style.color
  if (style.background) cell.backgroundColor = style.background
  if (style.size) cell.fontSize = style.size
  if (style.height) cell.height = style.height
  if (style.border !== false) {
    cell.borderColor = BORDER
    cell.borderStyle = "thin"
  }
  return cell
}

function headerCell(value: string): CellObject {
  return {
    ...styledCell(value, { bold: true, color: "#FFFFFF", background: TEAL, height: 32 }),
    alignVertical: "center",
    borderStyle: "thin",
    borderColor: "#FFFFFF",
  }
}

function guideTitleRow(text: string): Row {
  return [styledCell(text, { bold: true, color: TEAL, size: 14, border: false }), null]
}

function guideNoteRow(text: string): Row {
  return [styledCell(text, { color: MUTED, border: false }), null]
}

function guideSectionRow(text: string): Row {
  return [
    styledCell(text, { bold: true, color: BRASS, background: BRASS_SOFT, size: 12, height: 24 }),
    styledCell("", { background: BRASS_SOFT }),
  ]
}

function guidePairRow(label: string, text: string, highlightLabel = true): Row {
  return [
    styledCell(label, {
      bold: true,
      color: highlightLabel ? TEAL : INK,
      background: highlightLabel ? TEAL_SOFT : undefined,
    }),
    styledCell(text, { color: INK }),
  ]
}

function guideHeaderRow(left: string, right: string): Row {
  return [headerCell(left), headerCell(right)]
}

const BLANK_ROW: Row = [null, null]

const GUIDE_STEPS: readonly [string, string][] = [
  [
    "Langkah 1",
    'Buka sheet "Bahan Ajar" lalu isi satu baris untuk satu bahan ajar, mulai baris ke-2 (tepat di bawah baris header).',
  ],
  [
    "Langkah 2",
    "Jangan menghapus, menggeser, atau mengganti nama kolom di baris pertama. Kolom tambahan di sebelah kanan diabaikan.",
  ],
  [
    "Langkah 3",
    "Kolom dengan tanda * wajib diisi. Kolom lain boleh dikosongkan.",
  ],
  [
    "Langkah 4",
    "Nilai Jenis Bahan Ajar, Prodi, Progress Penulisan, dan ND ke KEU harus sama dengan salah satu pilihan di bawah (tidak peka huruf besar/kecil).",
  ],
  [
    "Langkah 5",
    "Similarity: kosongkan agar dihitung otomatis dari judul (dibandingkan dengan data di database dan baris valid sebelumnya), atau isi angka 0-100 tanpa tanda %. Sel berformat persen (mis. 45%) dibaca sesuai nilainya.",
  ],
  [
    "Langkah 6",
    "Total Honor: isi angka rupiah 0 atau lebih (mis. 3000000, 3.000.000, atau Rp 3.000.000), atau kosongkan bila tanpa honor.",
  ],
  [
    "Langkah 7",
    "Berkas SK: isi pasangan Tahun SK 1/Tautan SK 1 sampai Tahun SK 3/Tautan SK 3. Pasangan yang kosong diabaikan; maksimal tiga berkas SK per impor.",
  ],
  [
    "Langkah 8",
    "Baris yang tidak valid tidak akan diimpor. Perbaiki baris tersebut di file lalu unggah ulang seluruh file.",
  ],
  [
    "Langkah 9",
    "Simpan file sebagai Excel Workbook (*.xlsx). File .xls, .csv, atau file kosong tidak didukung.",
  ],
  [
    "Langkah 10",
    "Satu file maksimal 10 MB dan 1.000 baris data. Untuk data lebih banyak, bagi menjadi beberapa file.",
  ],
]

const GUIDE_EXAMPLES: Readonly<Record<string, string>> = {
  judul: "Akuntansi Sektor Publik: Teori dan Praktik",
  jenis: "Buku Ajar",
  prodi: "Akuntansi",
  progress: "Proses Pengerjaan",
  nd: "Belum",
  terbit: "Belum terbit",
  similarity: "Kosongkan agar otomatis, atau isi angka 0-100 (mis. 12,5)",
  honor: "3000000",
  timEksternal: "Tim BPPK Angkatan 2025",
  timPenyusun: "Dr. Siti Rahma, M.Ak.\nBudi Santoso, M.Ak.",
  catatan: "Dalam proses review mitra bestari.",
  tahunSk1: "2025",
  tautanSk1: "https://drive.google.com/file/d/abc123/view",
  tahunSk2: "2026",
  tautanSk2: "https://drive.google.com/file/d/def456/view",
  tahunSk3: "(kosongkan bila tidak ada)",
  tautanSk3: "(kosongkan bila tidak ada)",
}

function buildGuideRows(): Row[] {
  const rows: Row[] = []
  rows.push(guideTitleRow("Petunjuk Impor Bahan Ajar"))
  rows.push(
    guideNoteRow(
      'Template ini dipakai pada menu Tambah > Impor Excel di aplikasi Monitoring Bahan Ajar. Data yang diimpor ada di sheet "Bahan Ajar".',
    ),
  )
  rows.push(BLANK_ROW)

  rows.push(guideSectionRow("Cara pakai"))
  for (const [label, text] of GUIDE_STEPS) rows.push(guidePairRow(label, text))
  rows.push(BLANK_ROW)

  rows.push(guideSectionRow("Daftar kolom"))
  rows.push(guideHeaderRow("Kolom", "Keterangan"))
  for (const column of IMPORT_COLUMNS) {
    const title = column.required ? `${column.header} *` : column.header
    const status = column.required ? "Wajib" : "Opsional"
    rows.push(guidePairRow(title, `${status}. ${column.hint}`))
  }
  rows.push(BLANK_ROW)

  rows.push(guideSectionRow("Pilihan nilai yang valid (tidak peka huruf besar/kecil)"))
  for (const group of IMPORT_OPTION_GROUPS) {
    rows.push(guidePairRow(group.label, group.options.join(", ")))
  }
  rows.push(BLANK_ROW)

  rows.push(guideSectionRow("Contoh pengisian (ilustrasi saja, jangan diisi di sheet Petunjuk)"))
  rows.push(guideHeaderRow("Kolom", "Contoh isian"))
  for (const column of IMPORT_COLUMNS) {
    rows.push(guidePairRow(column.header, GUIDE_EXAMPLES[column.field] ?? ""))
  }
  return rows
}

/** Susun workbook template: sheet "Bahan Ajar" (header saja) + sheet "Petunjuk". */
export function buildImportTemplateSheets(): Sheet<FileContent>[] {
  const headerRow: Row = IMPORT_COLUMNS.map((column) => headerCell(column.header))
  return [
    {
      sheet: IMPORT_SHEET_NAME,
      data: [headerRow],
      columns: IMPORT_COLUMNS.map((column) => ({ width: column.width })),
      stickyRowsCount: 1,
    },
    {
      sheet: IMPORT_GUIDE_SHEET_NAME,
      data: buildGuideRows(),
      columns: [{ width: 34 }, { width: 108 }],
      showGridLines: false,
    },
  ]
}

/** Unduh template impor `.xlsx` langsung dari browser. */
export async function downloadImportTemplate(): Promise<void> {
  await writeXlsxFile(buildImportTemplateSheets(), {
    fontFamily: "Calibri",
    fontSize: 11,
  }).toFile(IMPORT_TEMPLATE_FILENAME)
}

/** Ekspor tipe sel agar tidak dianggap tidak terpakai oleh TypeScript saat berbagi helper. */
export type TemplateCell = Cell
