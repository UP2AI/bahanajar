import * as React from "react"
import { ArrowBack, Event, Pencil, Print, Trash2 } from "@/components/ui/icon"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PANEL_CLASS } from "@/components/ui/misc"
import { cn } from "@/lib/cn"
import { formatDateTime, formatRupiah, relativeTime } from "@/lib/format"
import {
  formatTanggalIndonesia,
  hitungHonorRow,
  hitungHonorTotals,
  HONOR_KOTA,
  HONOR_SIGNATORIES,
  honorGolonganPrintLabel,
  honorRoleLabel,
  pphPercentLabel,
  terbilangRupiah,
} from "@/lib/honor"
import type { BahanAjar, Honor, HonorReference } from "@/lib/types"

interface HonorDetailProps {
  honor: Honor
  /** Record Bahan Ajar yang tertaut (bila masih ada di database utama). */
  record?: BahanAjar | null
  reference: HonorReference
  backLabel: string
  onBack: () => void
  onEdit: () => void
  onDelete: () => void
  onPrint: () => void
}

function DetailItem({
  label,
  children,
  full,
}: {
  label: string
  children: React.ReactNode
  full?: boolean
}) {
  return (
    <div className={full ? "sm:col-span-2" : undefined}>
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd className="mt-1 text-sm leading-relaxed break-words whitespace-pre-line text-ink">
        {children}
      </dd>
    </div>
  )
}

function Dash() {
  return <span className="text-muted">-</span>
}

/**
 * Halaman penuh detail Daftar honor: identitas & uraian, ringkasan perhitungan,
 * tabel penerima (desktop) / kartu (mobile), serta pejabat penanda tangan dari
 * referensi Pengaturan.
 */
export function HonorDetail({
  honor,
  record,
  reference,
  backLabel,
  onBack,
  onEdit,
  onDelete,
  onPrint,
}: HonorDetailProps) {
  const totals = React.useMemo(() => hitungHonorTotals(honor.ROWS), [honor.ROWS])
  const title = honor.JUDUL.trim() || "(Tanpa judul)"
  const tanggalText = formatTanggalIndonesia(honor.TANGGAL)

  return (
    <div className="animate-rise mx-auto w-full max-w-6xl">
      <div className="mb-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="-ml-2 text-muted hover:text-ink"
        >
          <ArrowBack className="size-4" aria-hidden="true" />
          {backLabel}
        </Button>
      </div>

      <div className="flex flex-col gap-5">
        <section className={cn(PANEL_CLASS, "p-5 sm:p-6")} aria-labelledby="honor-judul">
          <p className="text-xs font-medium text-muted">Detail daftar honor</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {record?.JENIS_BAHAN_AJAR && <Badge tone="neutral">{record.JENIS_BAHAN_AJAR}</Badge>}
            {record?.PRODI && <Badge tone="primary">{record.PRODI}</Badge>}
            {!record && honor.ID_BAHAN_AJAR && (
              <Badge tone="warn">Data bahan ajar tidak ditemukan</Badge>
            )}
            <Badge tone="info" className="gap-1">
              <Event className="size-3" aria-hidden="true" />
              {tanggalText}
            </Badge>
            <Badge tone="brass">{totals.penerima} penerima</Badge>
          </div>
          <h1
            id="honor-judul"
            className="font-display mt-3 text-[1.55rem] leading-snug font-semibold text-balance text-ink sm:text-[1.9rem]"
          >
            {title}
          </h1>
          <p className="mt-1.5 max-w-[76ch] text-pretty text-xs leading-relaxed text-muted">
            Daftar honor ini tercatat untuk bahan ajar {record ? "di database utama" : "yang sudah tidak ada di database utama"}.
            Gunakan tombol Cetak / Simpan PDF untuk mencetak lembar honor sesuai template.
          </p>

          <div
            role="group"
            aria-label="Ringkasan daftar honor"
            className="mt-5 grid grid-cols-2 gap-2.5 lg:grid-cols-4"
          >
            <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-3">
              <p className="text-[11px] font-medium text-muted">Jumlah penerima</p>
              <p className="tabular mt-1 text-xl leading-none font-semibold text-ink">
                {totals.penerima}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-3">
              <p className="text-[11px] font-medium text-muted">Jumlah Bruto</p>
              <p className="tabular mt-1 text-lg leading-tight font-semibold text-ink">
                {formatRupiah(totals.bruto)}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-3">
              <p className="text-[11px] font-medium text-muted">Pot PPh</p>
              <p className="tabular mt-1 text-lg leading-tight font-semibold text-ink">
                {formatRupiah(totals.pph)}
              </p>
            </div>
            <div className="rounded-xl border border-primary/25 bg-primary-soft px-3.5 py-3">
              <p className="text-[11px] font-medium text-primary">Jumlah Dibayarkan</p>
              <p className="tabular mt-1 text-lg leading-tight font-semibold text-primary">
                {formatRupiah(totals.dibayar)}
              </p>
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-line bg-surface-2/50 px-4 py-3">
            <p className="text-[11px] font-medium text-muted">Terbilang</p>
            <p className="mt-0.5 text-sm font-semibold break-words text-ink">
              {terbilangRupiah(totals.dibayar)}
            </p>
          </div>

          <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 border-t border-line pt-4 sm:grid-cols-2">
            <DetailItem label="Tanggal daftar">{tanggalText}</DetailItem>
            <DetailItem label="Bahan ajar terkait">
              {record?.JUDUL?.trim() || honor.JUDUL.trim() || <Dash />}
            </DetailItem>
            <DetailItem label="Uraian (setelah label Daftar:)" full>
              {honor.URAIAN.trim() || <Dash />}
            </DetailItem>
          </dl>

          <div className="mt-5 flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="danger-soft"
                onClick={onDelete}
                className="w-full sm:w-auto"
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Hapus
              </Button>
              <Button variant="secondary" onClick={onPrint} className="w-full sm:w-auto">
                <Print className="size-4" aria-hidden="true" />
                Cetak / Simpan PDF
              </Button>
            </div>
            <Button onClick={onEdit} className="w-full sm:w-auto">
              <Pencil className="size-4" aria-hidden="true" />
              Edit daftar honor
            </Button>
          </div>

          <div className="mt-4 flex flex-col gap-1 border-t border-line pt-4 text-[11px] leading-relaxed text-muted">
            <span>Dibuat: {formatDateTime(honor.CREATED_AT)}</span>
            <span>
              Terakhir diperbarui: {formatDateTime(honor.UPDATED_AT)} (
              {relativeTime(honor.UPDATED_AT)})
            </span>
            {honor.ID && <span className="font-mono break-all">ID: {honor.ID}</span>}
          </div>
        </section>

        <section className={cn(PANEL_CLASS, "overflow-hidden")} aria-labelledby="honor-penerima">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3.5 sm:px-5">
            <div>
              <h2 id="honor-penerima" className="text-sm font-semibold text-ink">
                Penerima honor
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                Jumlah Bruto = nilai Tarif; Jumlah Dibayarkan = Jumlah Bruto - Pot PPh.
              </p>
            </div>
            <Badge tone="neutral">{honor.ROWS.length} baris</Badge>
          </div>

          {honor.ROWS.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted sm:px-5">
              Belum ada penerima honor pada daftar ini.
            </p>
          ) : (
            <>
              {/* Tabel desktop */}
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[980px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-line bg-surface-2/70 text-[11px] text-muted">
                      <th scope="col" className="w-10 px-3 py-2.5 text-center font-medium">No.</th>
                      <th scope="col" className="px-3 py-2.5 font-medium">Nama</th>
                      <th scope="col" className="px-3 py-2.5 font-medium">Jabatan</th>
                      <th scope="col" className="px-3 py-2.5 font-medium">Golongan</th>
                      <th scope="col" className="px-3 py-2.5 font-medium">NPWP / NIK</th>
                      <th scope="col" className="px-3 py-2.5 text-center font-medium">Jam</th>
                      <th scope="col" className="px-3 py-2.5 text-right font-medium">Tarif</th>
                      <th scope="col" className="px-3 py-2.5 text-right font-medium">Bruto</th>
                      <th scope="col" className="px-3 py-2.5 text-right font-medium">Pot PPh</th>
                      <th scope="col" className="px-3 py-2.5 text-right font-medium">Dibayarkan</th>
                      <th scope="col" className="px-3 py-2.5 font-medium">Bank / Rekening</th>
                    </tr>
                  </thead>
                  <tbody>
                    {honor.ROWS.map((row, index) => {
                      const calc = hitungHonorRow(row)
                      return (
                        <tr key={row.id} className="border-b border-line align-top last:border-b-0">
                          <td className="tabular px-3 py-3 text-center text-muted">{index + 1}</td>
                          <td className="px-3 py-3">
                            <div className="font-semibold break-words text-ink">
                              {row.nama.trim() || <Dash />}
                            </div>
                            <div className="mt-0.5 text-[11px] text-muted">
                              {honorRoleLabel(row.peran)}
                            </div>
                          </td>
                          <td className="px-3 py-3 leading-relaxed break-words text-ink-soft">
                            {row.jabatan.trim() || <Dash />}
                          </td>
                          <td className="px-3 py-3 leading-relaxed break-words text-ink-soft">
                            {row.golongan.trim() ? (
                              <>
                                {honorGolonganPrintLabel(row.golongan)}
                                <span className="mt-0.5 block text-[11px] text-muted">
                                  PPh {pphPercentLabel(calc.pphRate)}
                                </span>
                              </>
                            ) : (
                              <Dash />
                            )}
                          </td>
                          <td className="px-3 py-3 text-[11px] leading-relaxed break-all text-ink-soft">
                            {row.npwpNik.trim() || <Dash />}
                          </td>
                          <td className="px-3 py-3 text-center text-ink-soft">
                            {row.jam.trim() || <Dash />}
                          </td>
                          <td className="tabular px-3 py-3 text-right whitespace-nowrap text-ink-soft">
                            {formatRupiah(calc.tarif)}
                          </td>
                          <td className="tabular px-3 py-3 text-right whitespace-nowrap text-ink-soft">
                            {formatRupiah(calc.bruto)}
                          </td>
                          <td className="tabular px-3 py-3 text-right whitespace-nowrap text-ink-soft">
                            {calc.pph > 0 ? formatRupiah(calc.pph) : <Dash />}
                          </td>
                          <td className="tabular px-3 py-3 text-right font-semibold whitespace-nowrap text-ink">
                            {formatRupiah(calc.dibayar)}
                          </td>
                          <td className="px-3 py-3 leading-relaxed break-words text-ink-soft">
                            <span className="block">{row.bank.trim() || "-"}</span>
                            <span className="mt-0.5 block text-[11px] break-all text-muted">
                              {row.noRekening.trim() || "-"}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Kartu mobile/tablet */}
              <ul className="flex flex-col gap-3 p-4 sm:p-5 lg:hidden">
                {honor.ROWS.map((row, index) => {
                  const calc = hitungHonorRow(row)
                  return (
                    <li
                      key={row.id}
                      aria-label={`Penerima ${index + 1}: ${row.nama.trim() || "tanpa nama"}`}
                      className="rounded-xl border border-line bg-surface p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="tabular text-xs font-medium text-muted">
                          #{index + 1}
                        </span>
                        <Badge tone="primary">{honorRoleLabel(row.peran)}</Badge>
                      </div>
                      <p className="mt-1.5 text-sm font-semibold break-words text-ink">
                        {row.nama.trim() || "(Tanpa nama)"}
                      </p>
                      {row.jabatan.trim() && (
                        <p className="mt-0.5 text-xs break-words text-muted">{row.jabatan.trim()}</p>
                      )}
                      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                        <div>
                          <dt className="text-[11px] text-muted">Golongan</dt>
                          <dd className="mt-0.5 break-words text-ink">
                            {row.golongan.trim() ? honorGolonganPrintLabel(row.golongan) : "-"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-muted">NPWP / NIK</dt>
                          <dd className="mt-0.5 break-all text-ink">{row.npwpNik.trim() || "-"}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-muted">Jam</dt>
                          <dd className="mt-0.5 break-words text-ink">{row.jam.trim() || "-"}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-muted">Tarif</dt>
                          <dd className="tabular mt-0.5 text-ink">{formatRupiah(calc.tarif)}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-muted">Bank</dt>
                          <dd className="mt-0.5 break-words text-ink">{row.bank.trim() || "-"}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] text-muted">No Rekening</dt>
                          <dd className="mt-0.5 break-all text-ink">{row.noRekening.trim() || "-"}</dd>
                        </div>
                      </dl>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line pt-2.5 text-xs">
                        <span className="text-muted">
                          Bruto{" "}
                          <span className="tabular font-medium text-ink">
                            {formatRupiah(calc.bruto)}
                          </span>
                        </span>
                        <span className="text-muted">
                          Pot PPh ({pphPercentLabel(calc.pphRate)}){" "}
                          <span className="tabular font-medium text-ink">
                            {formatRupiah(calc.pph)}
                          </span>
                        </span>
                        <span className="w-full text-muted sm:w-auto">
                          Dibayarkan{" "}
                          <span className="tabular font-semibold text-primary">
                            {formatRupiah(calc.dibayar)}
                          </span>
                        </span>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </section>

        <section className={cn(PANEL_CLASS, "p-5 sm:p-6")} aria-labelledby="honor-pejabat">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="honor-pejabat" className="text-sm font-semibold text-ink">
              Pejabat penanda tangan
            </h2>
            <span className="text-[11px] text-muted">
              Diatur di Pengaturan · Referensi honor
            </span>
          </div>
          <p className="mt-1 max-w-[72ch] text-xs leading-relaxed text-muted">
            Nama dan NIP berikut tercetak pada empat kolom tanda tangan di lembar Daftar honor.
          </p>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {HONOR_SIGNATORIES.map((def) => {
              const awalan =
                def.id === "pembuat" ? `${HONOR_KOTA}, ${tanggalText}` : def.awalan
              const nama = reference[def.namaKey].trim()
              const nip = reference[def.nipKey].trim()
              return (
                <div key={def.id} className="rounded-xl border border-line bg-surface-2/50 p-3.5">
                  <dt className="text-[11px] leading-relaxed text-muted">
                    <span className="block">{awalan}</span>
                    <span className="mt-0.5 block text-xs font-semibold text-ink">
                      {def.jabatan}
                    </span>
                  </dt>
                  <dd className="mt-2.5 text-[13px] leading-relaxed">
                    <span className={cn("block break-words", nama ? "font-medium text-ink" : "text-muted")}>
                      {nama || "-"}
                    </span>
                    <span className="mt-0.5 block text-xs break-words text-muted">
                      NIP {nip || "-"}
                    </span>
                  </dd>
                </div>
              )
            })}
          </dl>
        </section>
      </div>
    </div>
  )
}
