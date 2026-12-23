import {
  formatTanggalIndonesia,
  hitungHonorRow,
  hitungHonorTotals,
  HONOR_INSTANSI,
  HONOR_KOTA,
  HONOR_SIGNATORIES,
  HONOR_URAIAN_DEFAULT,
  honorGolonganPrintLabel,
  terbilangRupiah,
} from "./honor"
import type { Honor, HonorReference } from "./types"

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

const numberFormatter = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 })

/** Angka format Indonesia tanpa "Rp", mis. 1.000.000. */
function formatNumber(value: number): string {
  return numberFormatter.format(Math.round(value))
}

function colored(value: number): string {
  return value > 0 ? formatNumber(value) : "-"
}

const GRID_COLUMNS = [
  "3.2%",
  "10.6%",
  "9.5%",
  "4.2%",
  "14.5%",
  "4.8%",
  "7%",
  "7.4%",
  "6.8%",
  "9.8%",
  "6.8%",
  "15.4%",
] as const

/**
 * Susun dokumen HTML siap cetak untuk Daftar honor (A4 landscape), mengikuti
 * tata letak "DAFHON (1).pdf": kop instansi, uraian & tanggal, tabel 12 kolom
 * (NO..No Rekening), baris Jumlah & Terbilang, lalu empat kolom tanda tangan
 * (keterangan "Ditandatangani secara elektronik" hanya di kolom Atasan Pembuat
 * Daftar, tepat di atas nama dan rata kiri sejajar jabatan).
 */
export function buildHonorPrintHtml(honor: Honor, reference: HonorReference): string {
  const tanggalText = formatTanggalIndonesia(honor.TANGGAL)
  const uraian = honor.URAIAN.trim() || HONOR_URAIAN_DEFAULT
  const rows = honor.ROWS
  const totals = hitungHonorTotals(rows)

  const dataRows = rows
    .map((row, index) => {
      const calc = hitungHonorRow(row)
      const jam = row.jam.trim() || "-"
      return (
        `<tr class="data-row">` +
        `<td class="c">${index + 1}</td>` +
        `<td>${multilineOrDash(row.nama)}</td>` +
        `<td>${multilineOrDash(row.jabatan)}</td>` +
        `<td class="c">${escapeHtml(honorGolonganPrintLabel(row.golongan))}</td>` +
        `<td>${multilineOrDash(row.npwpNik)}</td>` +
        `<td class="c">${escapeHtml(jam)}</td>` +
        `<td class="r">${formatNumber(calc.tarif)}</td>` +
        `<td class="r">${formatNumber(calc.bruto)}</td>` +
        `<td class="r">${colored(calc.pph)}</td>` +
        `<td class="r">${formatNumber(calc.dibayar)}</td>` +
        `<td>${multilineOrDash(row.bank)}</td>` +
        `<td>${multilineOrDash(row.noRekening)}</td>` +
        `</tr>`
      )
    })
    .join("\n      ")

  const signatures = HONOR_SIGNATORIES.map((def) => {
    const firstLine = def.id === "pembuat" ? `${HONOR_KOTA}, ${tanggalText}` : def.awalan
    const nama = reference[def.namaKey].trim()
    const nip = reference[def.nipKey].trim()
    // Tanda tangan elektronik hanya untuk Atasan Pembuat Daftar.
    const esign = def.id === "atasan"
    return (
      `<div class="sig">` +
      `<p>${escapeHtml(firstLine)}</p>` +
      `<p>${escapeHtml(def.jabatan)}</p>` +
      `<div class="sig-space">` +
      (esign ? `<span class="faint">Ditandatangani secara elektronik</span>` : "") +
      `</div>` +
      `<p class="sig-name">${escapeHtml(nama || "-")}</p>` +
      `<p class="sig-nip">NIP ${escapeHtml(nip || "-")}</p>` +
      `</div>`
    )
  }).join("\n    ")

  const colgroup = GRID_COLUMNS.map((width) => `<col style="width:${width}">`).join("")
  const pageTitle = `Daftar Honor - ${honor.JUDUL.trim() || "Tanpa judul"}`

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(pageTitle)}</title>
<style>
  @page { size: A4 landscape; margin: 10mm 11mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 9px;
    line-height: 1.35;
    color: #111;
    background: #fff;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
    margin: 12px 16px 0;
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
  .sheet { max-width: 275mm; margin: 12px auto 32px; padding: 0 6px; }
  .kop {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 10mm;
    margin-bottom: 7mm;
  }
  .instansi {
    flex: 0 0 38%;
    font-size: 9.5pt;
    font-weight: bold;
    line-height: 1.4;
    text-transform: uppercase;
  }
  .instansi p { margin: 0; }
  .daftar { flex: 1 1 auto; min-width: 0; font-size: 9pt; line-height: 1.4; }
  .daftar p { margin: 0; }
  .daftar .daftar-row { display: flex; gap: 6px; }
  .daftar .label { font-weight: bold; flex: 0 0 auto; }
  .daftar .tanggal { margin-top: 3mm; }
  .daftar .tanggal .label { margin-right: 4px; }
  table.grid {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    font-size: 7.8pt;
    line-height: 1.3;
  }
  table.grid th, table.grid td {
    border: 1px solid #333;
    padding: 3px 4px;
    vertical-align: middle;
    word-wrap: break-word;
    overflow-wrap: anywhere;
  }
  table.grid thead th {
    background: #bdbdbd;
    text-align: center;
    font-weight: normal;
    vertical-align: middle;
  }
  table.grid thead tr.head-main th { padding: 4px 3px; }
  table.grid thead tr.head-sub th { padding: 3px 2px; }
  table.grid thead tr.head-num th { padding: 3px 2px; }
  table.grid tbody td { min-height: 8mm; }
  table.grid tbody tr.data-row td { height: 9.5mm; padding-top: 4px; padding-bottom: 4px; }
  td.c, th.c { text-align: center; }
  td.r { text-align: center; white-space: nowrap; }
  table.grid tbody tr.total td { font-weight: bold; padding: 5px 5px; }
  table.grid tbody tr.total td.label-jumlah { text-align: left; letter-spacing: 2px; }
  table.grid tbody tr.terbilang td { padding: 5px 5px; }
  .signatures {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 4mm;
    margin-top: 5mm;
    font-size: 8.8pt;
    line-height: 1.55;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .sig { flex: 1 1 0; min-width: 0; }
  .sig p { margin: 0; }
  .sig .sig-space {
    height: 23mm;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: flex-start;
  }
  .sig .faint {
    color: #9a9a9a;
    font-size: 7.5pt;
    line-height: 1.3;
    text-align: left;
    white-space: nowrap;
  }
  .sig .sig-name, .sig .sig-nip { overflow-wrap: anywhere; }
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
  <header class="kop">
    <div class="instansi">
      ${HONOR_INSTANSI.map((line) => `<p>${escapeHtml(line)}</p>`).join("\n      ")}
    </div>
    <div class="daftar">
      <div class="daftar-row">
        <span class="label">Daftar:</span>
        <span class="teks">${escapeHtml(uraian)}</span>
      </div>
      <p class="tanggal"><span class="label">Tanggal:</span> ${escapeHtml(tanggalText)}</p>
    </div>
  </header>

  <table class="grid">
    <colgroup>${colgroup}</colgroup>
    <thead>
      <tr class="head-main">
        <th>NO</th>
        <th>NAMA</th>
        <th>JABATAN</th>
        <th>GOL</th>
        <th>NPWP / NIK</th>
        <th>Jam</th>
        <th>Tarif</th>
        <th>Jumlah Bruto</th>
        <th>Pot PPh</th>
        <th>Jumlah<br>Dibayarkan</th>
        <th>Bank</th>
        <th>No Rekening</th>
      </tr>
      <tr class="head-sub">
        <th></th>
        <th></th>
        <th></th>
        <th></th>
        <th></th>
        <th></th>
        <th></th>
        <th>(6) x (7)</th>
        <th></th>
        <th>(8)- (9)</th>
        <th></th>
        <th></th>
      </tr>
      <tr class="head-num">
        ${Array.from({ length: 12 }, (_, index) => `<th>${index + 1}</th>`).join("")}
      </tr>
    </thead>
    <tbody>
      ${dataRows}
      <tr class="total">
        <td></td>
        <td class="label-jumlah">J U M L A H</td>
        <td colspan="5"></td>
        <td class="r">${formatNumber(totals.bruto)}</td>
        <td class="r">${colored(totals.pph)}</td>
        <td class="r">${formatNumber(totals.dibayar)}</td>
        <td colspan="2"></td>
      </tr>
      <tr class="terbilang">
        <td></td>
        <td>Terbilang</td>
        <td colspan="3"></td>
        <td colspan="7">${escapeHtml(terbilangRupiah(totals.dibayar))}</td>
      </tr>
    </tbody>
  </table>

  <footer class="signatures">
    ${signatures}
  </footer>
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
 * Buka jendela baru berisi lembar Daftar honor siap cetak lalu panggil dialog cetak.
 * Mengembalikan false bila jendela diblokir browser.
 */
export function openHonorPrint(honor: Honor, reference: HonorReference): boolean {
  const win = window.open("", "_blank")
  if (!win) return false
  win.document.open()
  win.document.write(buildHonorPrintHtml(honor, reference))
  win.document.close()
  win.focus()
  return true
}
