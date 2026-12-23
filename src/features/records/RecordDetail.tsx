import * as React from "react"
import {
  ArrowBack,
  CirclePlus,
  ExternalLink,
  FileText,
  Pencil,
  RotateCcw,
  Trash2,
  TriangleAlert,
} from "@/components/ui/icon"
import { Badge, type BadgeTone } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ProgressBar, PANEL_CLASS } from "@/components/ui/misc"
import { cn } from "@/lib/cn"
import {
  formatDateTime,
  formatPercent,
  formatRupiah,
  relativeTime,
} from "@/lib/format"
import { displayPublished, parseSkItems } from "@/lib/normalize"
import { ndTone, progressTone, similarityTone } from "@/lib/status"
import {
  SIMILARITY_THRESHOLD,
  type BahanAjar,
  type HistoryEntry,
} from "@/lib/types"

interface RecordDetailProps {
  record: BahanAjar
  context: "main" | "archive"
  onBack: () => void
  backLabel: string
  onEdit?: (record: BahanAjar) => void
  onDelete?: (record: BahanAjar) => void
  onRestore?: (record: BahanAjar) => void
}

function skHref(url: string): string | null {
  const value = url.trim()
  if (!value) return null
  if (/^https?:\/\//i.test(value)) return value
  if (/^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(value)) return `https://${value}`
  return null
}

const HISTORY_TONE: Record<string, BadgeTone> = {
  CREATE: "ok",
  UPDATE: "info",
  DELETE: "danger",
  RESTORE: "brass",
}

const HISTORY_DOT: Partial<Record<BadgeTone, string>> = {
  ok: "var(--c-ok)",
  info: "var(--c-info)",
  danger: "var(--c-danger)",
  brass: "var(--c-brass)",
  neutral: "var(--c-muted)",
}

const HISTORY_LABEL: Record<string, string> = {
  CREATE: "Ditambahkan",
  UPDATE: "Diperbarui",
  DELETE: "Dihapus",
  RESTORE: "Dipulihkan",
  CATATAN: "Catatan",
}

/** Detail riwayat: satu baris pendek tampil sebagai paragraf, banyak baris sebagai daftar. */
function HistoryDetails({ details }: { details: string }) {
  const lines = details
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (lines.length <= 1) {
    return (
      <p className="mt-1 text-[13px] leading-relaxed break-words whitespace-pre-line text-ink-soft">
        {details}
      </p>
    )
  }
  return (
    <ul className="mt-1.5 flex list-disc flex-col gap-0.5 pl-4 text-[13px] leading-relaxed break-words text-ink-soft marker:text-muted">
      {lines.map((line, index) => (
        <li key={index}>{line}</li>
      ))}
    </ul>
  )
}

function historyBadge(entry: HistoryEntry): { tone: BadgeTone; label: string } {
  return {
    tone: HISTORY_TONE[entry.action] ?? "neutral",
    label: HISTORY_LABEL[entry.action] ?? entry.action,
  }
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
      <dd className="mt-1 text-sm leading-relaxed break-words text-ink">{children}</dd>
    </div>
  )
}

export function RecordDetail({
  record,
  context,
  onBack,
  backLabel,
  onEdit,
  onDelete,
  onRestore,
}: RecordDetailProps) {
  const skItems = React.useMemo(() => parseSkItems(record.DAFTAR_SK), [record.DAFTAR_SK])
  const history = React.useMemo(() => [...record.HISTORY].reverse(), [record.HISTORY])
  const simTone = similarityTone(record.SIMILARITY, SIMILARITY_THRESHOLD)
  const hasCatatan = record.CATATAN.trim().length > 0
  const hasTimEksternal = record.TIM_EKSTERNAL_BPPK.trim().length > 0
  const hasTimPenyusun = record.TIM_PENYUSUN.trim().length > 0
  const deletedAtValid =
    Boolean(record.DELETED_AT) && !Number.isNaN(new Date(record.DELETED_AT).getTime())
  const deletedAtLabel = deletedAtValid ? (
    <span>
      {formatDateTime(record.DELETED_AT)}{" "}
      <span className="text-xs text-muted">({relativeTime(record.DELETED_AT)})</span>
    </span>
  ) : null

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
        <section className={cn(PANEL_CLASS, "p-5 sm:p-6")} aria-labelledby="detail-judul">
          <p className="text-xs font-medium text-muted">Detail bahan ajar</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {context === "archive" && <Badge tone="brass">Di arsip</Badge>}
            {record.JENIS_BAHAN_AJAR && <Badge tone="neutral">{record.JENIS_BAHAN_AJAR}</Badge>}
            {record.PRODI && <Badge tone="primary">{record.PRODI}</Badge>}
          </div>
          <h1
            id="detail-judul"
            className="font-display mt-3 text-[1.55rem] leading-snug font-semibold text-balance text-ink sm:text-[1.9rem]"
          >
            {record.JUDUL || "(Tanpa judul)"}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            {context === "archive"
              ? "Data ini tersimpan di arsip dan dapat dipulihkan ke database utama."
              : "Informasi lengkap, berkas SK, dan riwayat perubahan."}
          </p>

          <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-3">
              <p className="text-[11px] font-medium text-muted">Progress penulisan</p>
              <div className="mt-1.5">
                <Badge tone={progressTone(record.PROGRESS_PENULISAN)}>
                  {record.PROGRESS_PENULISAN || "Belum diisi"}
                </Badge>
              </div>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-3">
              <p className="text-[11px] font-medium text-muted">ND ke KEU</p>
              <div className="mt-1.5">
                <Badge tone={record.ND_KE_KEU ? ndTone(record.ND_KE_KEU) : "neutral"}>
                  {record.ND_KE_KEU || "Belum diisi"}
                </Badge>
              </div>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-3">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-[11px] font-medium text-muted">Penyelesaian</p>
                <p className="tabular text-sm font-semibold text-ink">
                  {formatPercent(record.PERSENTASE_PENYELESAIAN)}
                </p>
              </div>
              <ProgressBar value={record.PERSENTASE_PENYELESAIAN} className="mt-2.5" />
            </div>
          </div>

          <div className="mt-5 flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            {context === "main" ? (
              <>
                <Button
                  variant="danger-soft"
                  onClick={() => onDelete?.(record)}
                  className="w-full sm:w-auto"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  Hapus
                </Button>
                <Button onClick={() => onEdit?.(record)} className="w-full sm:w-auto">
                  <Pencil className="size-4" aria-hidden="true" />
                  Edit bahan ajar
                </Button>
              </>
            ) : (
              <>
                <p className="text-xs leading-relaxed text-muted">
                  Pemulihan ditolak bila ID yang sama sudah ada di database utama.
                </p>
                <Button onClick={() => onRestore?.(record)} className="w-full sm:w-auto">
                  <RotateCcw className="size-4" aria-hidden="true" />
                  Pulihkan ke database
                </Button>
              </>
            )}
          </div>
        </section>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section
            className={cn(PANEL_CLASS, "p-5 sm:p-6")}
            aria-labelledby="detail-informasi"
          >
            <h2
              id="detail-informasi"
              className="mb-4 flex items-center gap-2 text-[13px] font-semibold text-ink"
            >
              <span className="h-3.5 w-1 rounded-full bg-brass-bright" aria-hidden="true" />
              Informasi
            </h2>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <DetailItem label="Jenis bahan ajar">{record.JENIS_BAHAN_AJAR || "-"}</DetailItem>
              <DetailItem label="Prodi">{record.PRODI || "-"}</DetailItem>
              {context === "archive" && (
                <DetailItem label="Tanggal dihapus" full>
                  {deletedAtLabel ?? (
                    <span className="text-muted">
                      Tidak tercatat (data dihapus sebelum kolom tanggal hapus ditambahkan).
                    </span>
                  )}
                </DetailItem>
              )}
              <DetailItem label="Similarity judul">
                <span className="inline-flex flex-wrap items-center gap-2">
                  <span className="tabular font-medium">{formatPercent(record.SIMILARITY)}</span>
                  {simTone !== "neutral" && (
                    <Badge tone={simTone}>
                      {simTone === "danger" ? "Kemiripan sangat tinggi" : "Perlu ditinjau"}
                    </Badge>
                  )}
                </span>
              </DetailItem>
              <DetailItem label="Total honor">
                <span className="tabular font-medium">{formatRupiah(record.TOTAL_HONOR)}</span>
              </DetailItem>
              <DetailItem label="Sudah terbit">
                <span
                  className={
                    displayPublished(record.SUDAH_TERBIT) === "Belum terbit"
                      ? "text-muted"
                      : undefined
                  }
                >
                  {displayPublished(record.SUDAH_TERBIT)}
                </span>
              </DetailItem>
              <DetailItem label="Tim eksternal BPPK">
                {hasTimEksternal ? (
                  <span className="whitespace-pre-line">{record.TIM_EKSTERNAL_BPPK}</span>
                ) : (
                  <span className="text-muted">-</span>
                )}
              </DetailItem>
              <DetailItem label="Berkas SK" full>
                {skItems.length === 0 ? (
                  <span className="text-muted">Belum ada berkas SK.</span>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {skItems.map((item, index) => {
                      const href = skHref(item.url)
                      const label = item.year ? `SK ${item.year}` : "Berkas SK"
                      if (href) {
                        return (
                          <a
                            key={`${item.year}-${item.url}-${index}`}
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 text-xs font-medium text-primary transition-colors hover:border-primary/40 hover:bg-primary-soft"
                          >
                            <FileText className="size-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{label}</span>
                            <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
                          </a>
                        )
                      }
                      if (!item.url) {
                        return (
                          <span
                            key={`${item.year}-${index}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 text-xs font-medium text-ink-soft"
                          >
                            <FileText className="size-3.5" aria-hidden="true" />
                            {label}
                          </span>
                        )
                      }
                      return (
                        <span
                          key={`${item.year}-${item.url}-${index}`}
                          title="Tautan tidak dikenali sebagai URL"
                          className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-warn/30 bg-warn-soft px-2.5 py-1.5 text-xs font-medium text-warn"
                        >
                          <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {label}: {item.url}
                          </span>
                        </span>
                      )
                    })}
                  </div>
                )}
              </DetailItem>
              <DetailItem label="Tim penyusun" full>
                {hasTimPenyusun ? (
                  <span className="whitespace-pre-line">{record.TIM_PENYUSUN}</span>
                ) : (
                  <span className="text-muted">-</span>
                )}
              </DetailItem>
              <DetailItem label="Catatan" full>
                {hasCatatan ? (
                  <span className="whitespace-pre-line">{record.CATATAN}</span>
                ) : (
                  <span className="text-muted">-</span>
                )}
              </DetailItem>
            </dl>
          </section>

          <section
            className={cn(PANEL_CLASS, "h-fit p-5 sm:p-6")}
            aria-labelledby="detail-riwayat"
          >
            <h2
              id="detail-riwayat"
              className="mb-4 flex items-center gap-2 text-[13px] font-semibold text-ink"
            >
              <span className="h-3.5 w-1 rounded-full bg-brass-bright" aria-hidden="true" />
              Riwayat perubahan
              {history.length > 0 && (
                <span className="tabular rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-semibold text-muted">
                  {history.length}
                </span>
              )}
            </h2>

            {history.length > 0 ? (
              <ol className="flex flex-col">
                {history.map((entry, index) => {
                  const badge = historyBadge(entry)
                  const isLast = index === history.length - 1
                  return (
                    <li key={`${entry.date}-${index}`} className="relative flex gap-3 pb-4 last:pb-0">
                      {!isLast && (
                        <span
                          className="absolute top-5 left-[7px] h-[calc(100%-16px)] w-px bg-line"
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className="relative z-10 mt-1 flex size-4 shrink-0 items-center justify-center rounded-full border-2 border-surface"
                        style={{
                          backgroundColor: HISTORY_DOT[historyBadge(entry).tone] ?? "var(--c-muted)",
                        }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <Badge tone={badge.tone}>{badge.label}</Badge>
                          <span
                            className="text-[11px] text-muted"
                            title={entry.date ? formatDateTime(entry.date) : undefined}
                          >
                            {entry.date ? relativeTime(entry.date) : ""}
                          </span>
                        </div>
                        {entry.details && <HistoryDetails details={entry.details} />}
                        {entry.date && (
                          <p className="mt-0.5 text-[11px] text-muted">
                            {formatDateTime(entry.date)}
                          </p>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ol>
            ) : record.HISTORY_RAW ? (
              <p className="rounded-xl border border-line bg-surface-2 px-3.5 py-3 text-[13px] leading-relaxed break-words whitespace-pre-line text-ink-soft">
                {record.HISTORY_RAW}
              </p>
            ) : (
              <p className="flex items-center gap-2 rounded-xl border border-dashed border-line-strong px-3.5 py-3 text-[13px] text-muted">
                <CirclePlus className="size-4" aria-hidden="true" />
                Belum ada riwayat perubahan untuk data ini.
              </p>
            )}

            <div className="mt-5 flex flex-col gap-1 border-t border-line pt-4 text-[11px] leading-relaxed text-muted">
              <span>Dibuat: {formatDateTime(record.CREATED_AT)}</span>
              <span>Terakhir diperbarui: {formatDateTime(record.UPDATED_AT)}</span>
              {context === "archive" && (
                <span>
                  Dihapus: {deletedAtValid ? formatDateTime(record.DELETED_AT) : "tidak tercatat"}
                </span>
              )}
              {record.ID && <span className="font-mono break-all">ID: {record.ID}</span>}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
