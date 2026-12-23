import { CHECKLIST_SECTIONS, CHECKLIST_TITLE } from "./checklist"
import { formatPeople } from "./names"
import type { Checklist } from "./types"

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

/** Teks dengan baris baru dipertahankan; nilai kosong ditampilkan sebagai "-". */
function multilineOrDash(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return "-"
  return escapeHtml(trimmed).replace(/\r?\n/g, "<br>")
}

/** Teks dengan baris baru dipertahankan; nilai kosong dibiarkan kosong. */
function multilineOrEmpty(value: string): string {
  return escapeHtml(value.trim()).replace(/\r?\n/g, "<br>")
}

function metaRow(label: string, value: string): string {
  return (
    `<tr><td class="meta-label">${escapeHtml(label)}</td>` +
    `<td class="meta-sep">:</td>` +
    `<td class="meta-value">${multilineOrDash(value)}</td></tr>`
  )
}

/**
 * Susun dokumen HTML siap cetak yang mengikuti tata letak "Lembar Checklist.docx":
 * judul, enam baris identitas, lalu tabel No. / Aspek Buku Ajar / Ada / Tidak Ada / Komentar.
 */
export function buildChecklistPrintHtml(checklist: Checklist): string {
  const rows: string[] = []
  for (const section of CHECKLIST_SECTIONS) {
    rows.push(
      `<tr class="section"><td class="cell-no">${section.code}.</td>` +
        `<td colspan="4">${escapeHtml(section.title)}</td></tr>`,
    )
    for (const item of section.items) {
      const state = checklist.ITEMS[item.key]
      const status = state?.status ?? ""
      const komentar = state?.komentar ?? ""
      rows.push(
        `<tr><td class="cell-no"></td>` +
          `<td>${escapeHtml(item.label)}</td>` +
          `<td class="cell-mark">${status === "ada" ? "&#10003;" : ""}</td>` +
          `<td class="cell-mark">${status === "tidak" ? "&#10003;" : ""}</td>` +
          `<td class="cell-komentar">${multilineOrEmpty(komentar)}</td></tr>`,
      )
    }
  }

  const pageTitle = `Lembar Checklist - ${checklist.JUDUL.trim() || "Tanpa judul"}`

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(pageTitle)}</title>
<style>
  @page { size: A4 portrait; margin: 16mm 15mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 10.5pt;
    line-height: 1.4;
    color: #111;
    background: #fff;
  }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
    margin: 12px 16px 0;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 12px;
    color: #333;
  }
  .toolbar button {
    font: inherit;
    font-weight: bold;
    padding: 7px 14px;
    border: 1px solid #003441;
    border-radius: 6px;
    background: #003441;
    color: #fff;
    cursor: pointer;
  }
  .sheet { max-width: 190mm; margin: 12px auto 32px; padding: 0 8px; }
  h1 {
    font-size: 13pt;
    line-height: 1.35;
    text-align: center;
    margin: 0 0 14px;
  }
  table.meta {
    width: 100%;
    border-collapse: collapse;
    margin: 0 0 12px;
    table-layout: fixed;
  }
  table.meta td { vertical-align: top; padding: 1.5px 0; }
  td.meta-label { width: 62mm; }
  td.meta-sep { width: 4mm; }
  td.meta-value { word-wrap: break-word; overflow-wrap: anywhere; }
  table.grid {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }
  table.grid th, table.grid td {
    border: 1px solid #333;
    padding: 3.5px 6px;
    vertical-align: top;
    word-wrap: break-word;
    overflow-wrap: anywhere;
  }
  table.grid thead th {
    text-align: center;
    font-weight: bold;
    background: #f0f0f0;
  }
  table.grid thead th.col-aspect { text-align: left; }
  col.c-no { width: 11mm; }
  col.c-ada { width: 14mm; }
  col.c-tidak { width: 19mm; }
  col.c-komentar { width: 40mm; }
  table.grid td.cell-no { text-align: center; }
  table.grid td.cell-mark { text-align: center; font-weight: bold; font-size: 11pt; }
  table.grid tr.section td { font-weight: bold; background: #f0f0f0; }
  thead { display: table-header-group; }
  tr { page-break-inside: avoid; break-inside: avoid; }
  @media print {
    .toolbar { display: none; }
    .sheet { max-width: none; margin: 0; padding: 0; }
  }
</style>
</head>
<body>
<div class="toolbar">
  <span>Jika dialog cetak tidak terbuka otomatis, klik tombol ini.</span>
  <button type="button" onclick="window.print()">Cetak / Simpan PDF</button>
</div>
<div class="sheet">
  <h1>${escapeHtml(CHECKLIST_TITLE)}</h1>
  <table class="meta">
    <tbody>
      ${metaRow("Nama Mata Kuliah Terkait", checklist.MATA_KULIAH)}
      ${metaRow("Judul Buku Ajar/Modul Ajar/Diktat", checklist.JUDUL)}
      ${metaRow("Nama Penulis", formatPeople(checklist.NAMA_PENULIS))}
      ${metaRow("Nama Reviewer Keilmuan", formatPeople(checklist.REVIEWER_KEILMUAN))}
      ${metaRow("Nama Editor", formatPeople(checklist.EDITOR))}
      ${metaRow("Nama Editor Tata Letak", formatPeople(checklist.EDITOR_TATA_LETAK))}
    </tbody>
  </table>
  <table class="grid">
    <colgroup>
      <col class="c-no">
      <col>
      <col class="c-ada">
      <col class="c-tidak">
      <col class="c-komentar">
    </colgroup>
    <thead>
      <tr>
        <th>No.</th>
        <th class="col-aspect">Aspek Buku Ajar</th>
        <th>Ada</th>
        <th>Tidak Ada</th>
        <th>Komentar</th>
      </tr>
    </thead>
    <tbody>
      ${rows.join("\n      ")}
    </tbody>
  </table>
</div>
<script>
  window.addEventListener("load", function () {
    setTimeout(function () {
      try { window.print(); } catch (error) {}
    }, 350);
  });
</script>
</body>
</html>`
}

/**
 * Buka jendela baru berisi lembar checklist siap cetak lalu panggil dialog cetak.
 * Mengembalikan false bila jendela diblokir browser.
 */
export function openChecklistPrint(checklist: Checklist): boolean {
  const win = window.open("", "_blank")
  if (!win) return false
  win.document.open()
  win.document.write(buildChecklistPrintHtml(checklist))
  win.document.close()
  win.focus()
  return true
}
