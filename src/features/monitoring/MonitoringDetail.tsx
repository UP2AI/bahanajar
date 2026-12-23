import * as React from "react"
import {
  ArrowBack,
  Construction,
  Event,
  ExternalLink,
  FormatListBulleted,
  Gavel,
  Payments,
  ReceiptLong,
  TaskAlt,
} from "@/components/ui/icon"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PANEL_CLASS, ProgressBar } from "@/components/ui/misc"
import { cn } from "@/lib/cn"
import { checklistProgress } from "@/lib/checklist"
import { formatDateTime, formatRupiah, relativeTime } from "@/lib/format"
import { formatTanggalIndonesia, hitungHonorTotals } from "@/lib/honor"
import {
  skHref,
  skLabel,
  totalHonorDibayar,
  type MonitoringSummary,
} from "@/lib/monitoring"
import { formatPeople, recordTeamNames } from "@/lib/names"
import { ndTone, progressTone } from "@/lib/status"
import type { SkItem } from "@/lib/types"

interface MonitoringDetailProps {
  summary: MonitoringSummary
  backLabel: string
  onBack: () => void
}

function ndDescription(status: string): string {
  switch (status.trim().toLocaleLowerCase("id-ID")) {
    case "kirim":
      return "ND ke KEU sudah dikirim."
    case "dalam proses":
      return "ND ke KEU sedang diproses."
    case "tanpa honor":
      return "Bahan ajar ini ditandai tanpa honor, sehingga tidak memerlukan ND ke KEU."
    case "belum":
      return "ND ke KEU belum diproses."
    default:
      return "Status ND ke KEU belum diisi pada data bahan ajar."
  }
}

function SummaryTile({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-3">
      <p className="text-[11px] font-medium text-muted">{label}</p>
      <div className="mt-1.5 flex min-h-6 flex-wrap items-center gap-1.5">{children}</div>
    </div>
  )
}

function CountValue({ value }: { value: number }) {
  return <span className="tabular text-xl leading-none font-semibold text-ink">{value}</span>
}

function SectionHeader({
  id,
  icon,
  title,
  badge,
  description,
}: {
  id: string
  icon: React.ReactNode
  title: string
  badge?: React.ReactNode
  description?: string
}) {
  return (
    <div className="border-b border-line px-4 py-3.5 sm:px-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-muted" aria-hidden="true">
          {icon}
        </span>
        <h2 id={id} className="text-sm font-semibold text-ink">
          {title}
        </h2>
        {badge}
      </div>
      {description && (
        <p className="mt-2 max-w-[86ch] text-xs leading-relaxed text-muted">{description}</p>
      )}
    </div>
  )
}

function EmptyLine({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-line bg-surface-2/60 px-4 py-4 text-[13px] leading-relaxed text-muted">
      {children}
    </p>
  )
}

function SkRow({ sk }: { sk: SkItem }) {
  const href = skHref(sk.url)
  const url = sk.url.trim()
  return (
    <li className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Badge tone="brass" className="shrink-0">
          {skLabel(sk)}
        </Badge>
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            title={`Buka ${skLabel(sk)}: ${url || href}`}
            className="inline-flex min-w-0 max-w-full items-center gap-1 text-[13px] text-primary hover:underline"
          >
            <span className="truncate">{url || href}</span>
            <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
          </a>
        ) : (
          <span className="min-w-0 text-[13px] leading-relaxed break-all text-muted">
            {url || "Tautan SK belum diisi."}
          </span>
        )}
      </div>
      {href && (
        <span className="shrink-0 text-[11px] text-muted sm:text-right">Berkas SK</span>
      )}
    </li>
  )
}

/**
 * Halaman penuh monitoring dokumen untuk satu judul: ND ke KEU, SK semua tahun,
 * daftar checklist, persekot, dan daftar honor yang sudah dibuat.
 */
export function MonitoringDetail({ summary, backLabel, onBack }: MonitoringDetailProps) {
  const { record, ndStatus, skItems, checklists, honors } = summary
  const title = record.JUDUL.trim() || "(Tanpa judul)"
  const nd = ndStatus.trim()
  const honorTotal = totalHonorDibayar(honors)
  const team = formatPeople(recordTeamNames(record))
  const eksternal = record.TIM_EKSTERNAL_BPPK.trim()
  const updatedAt = record.UPDATED_AT.trim()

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
        <section className={cn(PANEL_CLASS, "p-5 sm:p-6")} aria-labelledby="mon-judul">
          <p className="text-xs font-medium text-muted">Monitoring dokumen</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {record.JENIS_BAHAN_AJAR && <Badge tone="neutral">{record.JENIS_BAHAN_AJAR}</Badge>}
            {record.PRODI && <Badge tone="primary">{record.PRODI}</Badge>}
            {record.PROGRESS_PENULISAN && (
              <Badge tone={progressTone(record.PROGRESS_PENULISAN)}>
                {record.PROGRESS_PENULISAN}
              </Badge>
            )}
            <Badge tone={nd ? ndTone(nd) : "neutral"}>{nd || "ND belum diisi"}</Badge>
          </div>
          <h1
            id="mon-judul"
            className="font-display mt-3 text-[1.55rem] leading-snug font-semibold text-balance text-ink sm:text-[1.9rem]"
          >
            {title}
          </h1>
          <p className="mt-1.5 max-w-[78ch] text-pretty text-xs leading-relaxed text-muted">
            Ringkasan dokumen yang sudah dibuat untuk judul buku ini. Data diambil dari bahan ajar
            dan dokumen yang tertaut di Google Sheets.
          </p>

          <div
            role="group"
            aria-label="Ringkasan dokumen judul"
            className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5"
          >
            <SummaryTile label="ND ke KEU">
              <Badge tone={nd ? ndTone(nd) : "neutral"}>{nd || "Belum diisi"}</Badge>
            </SummaryTile>
            <SummaryTile label="SK semua tahun">
              <CountValue value={skItems.length} />
            </SummaryTile>
            <SummaryTile label="Daftar checklist">
              <CountValue value={checklists.length} />
            </SummaryTile>
            <SummaryTile label="Persekot">
              <Badge tone="brass">Segera</Badge>
            </SummaryTile>
            <SummaryTile label="Daftar honor">
              <CountValue value={honors.length} />
            </SummaryTile>
          </div>

          <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 border-t border-line pt-4 text-sm sm:grid-cols-2">
            <div className="min-w-0">
              <dt className="text-xs font-medium text-muted">Tim Penyusun</dt>
              <dd className="mt-1 leading-relaxed break-words text-ink">{team || "-"}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs font-medium text-muted">Tim Eksternal BPPK</dt>
              <dd className="mt-1 leading-relaxed break-words text-ink">{eksternal || "-"}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs font-medium text-muted">Terakhir diperbarui</dt>
              <dd className="mt-1 leading-relaxed text-ink">
                {formatDateTime(updatedAt)} ({relativeTime(updatedAt)})
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs font-medium text-muted">ID Bahan Ajar</dt>
              <dd className="mt-1 font-mono text-xs leading-relaxed break-all text-ink-soft">
                {record.ID}
              </dd>
            </div>
          </dl>
        </section>

        <div className="grid gap-4 md:grid-cols-2">
          <section
            className={cn(PANEL_CLASS, "p-5 sm:p-6")}
            aria-labelledby="mon-nd-title"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-info-soft text-info"
                aria-hidden="true"
              >
                <ReceiptLong className="size-4.5" />
              </span>
              <h2 id="mon-nd-title" className="text-sm font-semibold text-ink">
                ND Keuangan
              </h2>
              <Badge tone={nd ? ndTone(nd) : "neutral"}>{nd || "Belum diisi"}</Badge>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-ink">
              {nd ? `Status ND ke KEU: ${nd}.` : "Status ND ke KEU belum diisi."}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">{ndDescription(nd)}</p>
          </section>

          <section
            className={cn(PANEL_CLASS, "p-5 sm:p-6")}
            aria-labelledby="mon-persekot-title"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brass-soft text-brass"
                aria-hidden="true"
              >
                <Payments className="size-4.5" />
              </span>
              <h2 id="mon-persekot-title" className="text-sm font-semibold text-ink">
                Persekot
              </h2>
              <Badge tone="brass" className="gap-1">
                <Construction className="size-3" aria-hidden="true" />
                Segera
              </Badge>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-ink">
              Pencatatan persekot belum tersedia.
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              Fitur persekot dan penyelesaiannya sedang dalam pengembangan, jadi belum ada dokumen
              persekot yang dapat ditampilkan untuk judul ini.
            </p>
          </section>
        </div>

        <section className={cn(PANEL_CLASS, "overflow-hidden")} aria-labelledby="mon-sk-title">
          <SectionHeader
            id="mon-sk-title"
            icon={<Gavel className="size-4.5" />}
            title="SK Semua Tahun"
            badge={
              <Badge tone={skItems.length > 0 ? "brass" : "neutral"}>
                {skItems.length > 0 ? `${skItems.length} berkas` : "Belum ada"}
              </Badge>
            }
            description="Seluruh berkas SK dari kolom DAFTAR_SK bahan ajar, diurutkan dari tahun terbaru."
          />
          <div className="p-4 sm:p-5">
            {skItems.length === 0 ? (
              <EmptyLine>Belum ada SK yang tercatat untuk judul ini.</EmptyLine>
            ) : (
              <ul className="divide-y divide-line">
                {skItems.map((sk, index) => (
                  <SkRow key={`${sk.year}-${index}`} sk={sk} />
                ))}
              </ul>
            )}
          </div>
        </section>

        <section
          className={cn(PANEL_CLASS, "overflow-hidden")}
          aria-labelledby="mon-checklist-title"
        >
          <SectionHeader
            id="mon-checklist-title"
            icon={<TaskAlt className="size-4.5" />}
            title="Daftar Checklist"
            badge={
              <Badge tone={checklists.length > 0 ? "ok" : "neutral"}>
                {checklists.length > 0 ? `${checklists.length} dokumen` : "Belum ada"}
              </Badge>
            }
            description="Checklist kelengkapan yang sudah dibuat untuk judul ini beserta progres pemeriksaannya."
          />
          <div className="p-4 sm:p-5">
            {checklists.length === 0 ? (
              <EmptyLine>
                Belum ada checklist untuk judul ini. Buat checklist lewat menu Administrasi → Daftar
                checklist.
              </EmptyLine>
            ) : (
              <ul className="divide-y divide-line">
                {checklists.map((checklist) => {
                  const progress = checklistProgress(checklist.ITEMS)
                  const checklistTitle = checklist.JUDUL.trim() || "(Tanpa judul)"
                  return (
                    <li key={checklist.ID} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm leading-snug font-semibold break-words text-ink">
                            {checklistTitle}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-muted">
                            {checklist.MATA_KULIAH.trim()
                              ? `MK: ${checklist.MATA_KULIAH.trim()} · `
                              : ""}
                            Diperbarui {relativeTime(checklist.UPDATED_AT)}
                            {checklist.UPDATED_AT.trim()
                              ? ` (${formatDateTime(checklist.UPDATED_AT)})`
                              : ""}
                          </p>
                        </div>
                        <div className="w-full shrink-0 sm:w-52">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-ink">
                              {progress.checked}/{progress.total} diperiksa
                            </span>
                            <span className="tabular font-semibold text-ink">
                              {progress.percent}%
                            </span>
                          </div>
                          <ProgressBar
                            value={progress.percent}
                            className="mt-2"
                            tone={progress.unchecked === 0 ? "ok" : "auto"}
                            label={`Progres checklist ${checklistTitle}`}
                          />
                          <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                            <span className="font-medium text-ok">Ada {progress.ada}</span> ·{" "}
                            <span className="font-medium text-danger">
                              Tidak {progress.tidak}
                            </span>{" "}
                            · Belum {progress.unchecked}
                          </p>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </section>

        <section className={cn(PANEL_CLASS, "overflow-hidden")} aria-labelledby="mon-honor-title">
          <SectionHeader
            id="mon-honor-title"
            icon={<FormatListBulleted className="size-4.5" />}
            title="Daftar Honor"
            badge={
              <Badge tone={honors.length > 0 ? "primary" : "neutral"}>
                {honors.length > 0 ? `${honors.length} dokumen` : "Belum ada"}
              </Badge>
            }
            description={
              honorTotal > 0
                ? `Daftar honor yang sudah dibuat untuk judul ini. Total dibayarkan ${formatRupiah(honorTotal)} setelah potongan PPh.`
                : "Daftar honor yang sudah dibuat untuk judul ini beserta nominal yang dibayarkan setelah potongan PPh."
            }
          />
          <div className="p-4 sm:p-5">
            {honors.length === 0 ? (
              <EmptyLine>
                Belum ada daftar honor untuk judul ini. Buat daftar honor lewat menu Administrasi →
                Daftar honor.
              </EmptyLine>
            ) : (
              <ul className="divide-y divide-line">
                {honors.map((honor) => {
                  const totals = hitungHonorTotals(honor.ROWS)
                  const tanggal = formatTanggalIndonesia(honor.TANGGAL)
                  const uraian = honor.URAIAN.trim()
                  return (
                    <li key={honor.ID} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                        <div className="min-w-0 flex-1">
                          <p
                            className="line-clamp-2 text-sm leading-snug font-medium break-words text-ink"
                            title={uraian || undefined}
                          >
                            {uraian || `Daftar honor ${tanggal}`}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <Badge tone="info" className="gap-1">
                              <Event className="size-3" aria-hidden="true" />
                              {tanggal}
                            </Badge>
                            <Badge tone="brass">{totals.penerima} penerima</Badge>
                          </div>
                          <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                            Diperbarui {relativeTime(honor.UPDATED_AT)}
                            {honor.UPDATED_AT.trim()
                              ? ` (${formatDateTime(honor.UPDATED_AT)})`
                              : ""}
                          </p>
                        </div>
                        <div className="shrink-0 sm:text-right">
                          <p className="text-[11px] font-medium text-muted">Dibayarkan</p>
                          <p className="tabular mt-0.5 text-base leading-tight font-semibold text-ink">
                            {formatRupiah(totals.dibayar)}
                          </p>
                          <p className="tabular mt-0.5 text-[11px] text-muted">
                            Bruto {formatRupiah(totals.bruto)}
                          </p>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
