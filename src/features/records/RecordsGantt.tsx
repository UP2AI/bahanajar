import * as React from "react"
import { ChevronRight, ViewTimeline } from "@/components/ui/icon"
import { EmptyState } from "@/components/ui/misc"
import { cn } from "@/lib/cn"
import { formatDateTime } from "@/lib/format"
import { progressTone } from "@/lib/status"
import {
  buildGantt,
  formatYearRange,
  rangePercent,
  timePercent,
  yearCenterPercent,
  type GanttEvent,
  type GanttRow,
  type GanttSkYear,
} from "@/lib/gantt"
import type { BahanAjar } from "@/lib/types"

const EVENT_LABEL: Record<string, string> = {
  CREATE: "Ditambahkan",
  UPDATE: "Diperbarui",
  DELETE: "Dihapus",
  RESTORE: "Dipulihkan",
  CATATAN: "Catatan",
}

/** Warna titik peristiwa mengikuti aksi riwayat (semua memakai token tema). */
const EVENT_DOT_CLASS: Record<string, string> = {
  CREATE: "bg-primary",
  UPDATE: "bg-info",
  DELETE: "bg-danger",
  RESTORE: "bg-brass",
}

function eventTitle(event: GanttEvent): string {
  const label = EVENT_LABEL[event.action] ?? event.action
  const lines = [`${formatDateTime(event.time)} · ${label}`]
  if (event.details) lines.push(event.details)
  return lines.join("\n")
}

function skTitle(sk: GanttSkYear): string {
  const base = `SK ${sk.year}`
  if (sk.urls.length === 0) return `${base} · tautan belum diisi`
  return sk.urls.length === 1 ? `${base} · ${sk.urls[0]}` : `${base} · ${sk.urls.join(", ")}`
}

function rowSummary(row: GanttRow): string {
  if (row.startYear === null || row.endYear === null) return "Tahun SK belum tercatat"
  const parts = [`Rentang SK ${formatYearRange(row.startYear, row.endYear)}`]
  if (row.events.length > 0) parts.push(`${row.events.length} perubahan riwayat`)
  parts.push(`SK ${row.skYears.map((sk) => sk.year).join(", ")}`)
  return parts.join(" · ")
}

function GanttTableRow({
  row,
  minYear,
  maxYear,
  yearCount,
  onOpenDetail,
}: {
  row: GanttRow
  minYear: number
  maxYear: number
  yearCount: number
  onOpenDetail: (record: BahanAjar) => void
}) {
  const { record } = row
  const title = record.JUDUL.trim() || "(Tanpa judul)"
  const meta = [record.PRODI.trim(), record.PROGRESS_PENULISAN.trim()].filter(Boolean).join(" · ")
  const completed = progressTone(record.PROGRESS_PENULISAN) === "ok"
  const dated = row.startYear !== null && row.endYear !== null
  const rangeLabel = dated ? formatYearRange(row.startYear as number, row.endYear as number) : ""
  const bar = dated ? rangePercent(row.startYear as number, row.endYear as number, minYear, maxYear) : null
  const barTitle = rowSummary(row)

  return (
    <tr data-gantt-row={record.ID} className="group">
      <th
        scope="row"
        className="sticky left-0 z-10 border-t border-r border-line bg-surface px-3 py-3 text-left align-middle font-normal sm:px-4"
      >
        <button
          type="button"
          onClick={() => onOpenDetail(record)}
          title="Buka detail & riwayat lengkap"
          className="flex w-full items-start gap-1.5 text-left"
        >
          <span
            data-gantt-title=""
            className="line-clamp-2 min-w-0 flex-1 text-[13px] leading-snug font-semibold text-ink transition-colors group-hover:text-primary"
          >
            {title}
          </span>
          <ChevronRight
            className="mt-0.5 size-4 shrink-0 text-muted transition-colors group-hover:text-primary"
            aria-hidden="true"
          />
        </button>
        {meta && (
          <p className="mt-1 truncate text-[11px] leading-relaxed text-muted" title={meta}>
            {meta}
          </p>
        )}
        <span className="sr-only">{rowSummary(row)}</span>
      </th>
      <td
        colSpan={yearCount}
        className="relative border-t border-line px-0 py-0 align-middle transition-colors group-hover:bg-surface-2/40"
      >
        <div className="relative mx-2.5 h-14 sm:mx-3">
          {Array.from({ length: Math.max(0, yearCount - 1) }, (_, index) => (
            <span
              key={index}
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-2 w-px bg-line"
              style={{ left: `${((index + 1) / yearCount) * 100}%` }}
            />
          ))}

          {!bar || !dated ? (
            <span className="absolute inset-0 flex items-center text-[11px] text-muted">
              Tahun SK belum tercatat
            </span>
          ) : (
            <>
              <div
                data-gantt-bar={rangeLabel}
                data-gantt-done={completed ? "true" : "false"}
                title={barTitle}
                className={cn(
                  "absolute top-1/2 flex h-7 -translate-y-1/2 items-center rounded-lg border px-2",
                  completed
                    ? "border-done/50 bg-done-soft"
                    : "border-primary/30 bg-primary-soft",
                )}
                style={{ left: `${bar.left}%`, width: `${bar.width}%` }}
              >
                <span
                  className={cn(
                    "tabular truncate text-[11px] leading-none font-semibold whitespace-nowrap",
                    completed ? "text-done" : "text-primary",
                  )}
                >
                  {rangeLabel}
                </span>
              </div>

              {row.skYears.map((sk) => (
                <span
                  key={`sk-${sk.year}`}
                  data-gantt-sk={sk.year}
                  title={skTitle(sk)}
                  aria-hidden="true"
                  className="absolute top-1 size-2 -translate-x-1/2 rotate-45 rounded-[1px] border border-surface bg-brass shadow-sm"
                  style={{ left: `${yearCenterPercent(sk.year, minYear, maxYear)}%` }}
                />
              ))}

              {row.events.map((event, index) => (
                <span
                  key={`ev-${event.time}-${index}`}
                  data-gantt-event={event.action}
                  title={eventTitle(event)}
                  aria-hidden="true"
                  className={cn(
                    "absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface",
                    EVENT_DOT_CLASS[event.action] ?? "bg-muted",
                  )}
                  style={{ left: `${timePercent(event.time, minYear, maxYear)}%` }}
                />
              ))}
            </>
          )}
        </div>
      </td>
    </tr>
  )
}

/**
 * Gantt chart riwayat bahan ajar: sumbu horizontal = tahun, satu baris per bahan ajar.
 * Batang menunjukkan rentang tahun SK (DAFTAR_SK) tiap bahan ajar — hijau bila
 * status penulisannya Selesai, biru untuk status lain — belah ketupat menandai tahun
 * SK, dan titik menunjukkan tanggal perubahan riwayat yang berada di dalam rentang
 * tahun SK tersebut. Tanggal edit di luar rentang SK tidak memperpanjang batang dan
 * tidak ditampilkan di sini (tetap tersedia di halaman detail).
 */
export function RecordsGantt({
  records,
  onOpenDetail,
}: {
  records: readonly BahanAjar[]
  onOpenDetail: (record: BahanAjar) => void
}) {
  const model = React.useMemo(() => buildGantt(records), [records])

  if (model.minYear === null || model.maxYear === null || model.years.length === 0) {
    return (
      <EmptyState
        compact
        icon={<ViewTimeline className="size-5" aria-hidden="true" />}
        title="Tahun SK belum tersedia"
        description="Belum ada tahun pada SK (DAFTAR_SK) untuk bahan ajar yang ditampilkan. Isi tahun SK agar rentang tahun bahan ajar bisa tampil di Gantt chart."
      />
    )
  }

  const yearCount = model.years.length

  return (
    <div data-gantt-chart="">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-3 sm:px-5">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
            <ViewTimeline className="size-4 text-primary" aria-hidden="true" />
            Gantt chart riwayat
          </span>
          <span
            className="tabular rounded-full bg-surface-2 px-2.5 py-0.5 text-[11px] font-medium text-muted"
            title="Rentang tahun SK yang tampil di sumbu horizontal"
          >
            {formatYearRange(model.minYear, model.maxYear)} · {yearCount} tahun
          </span>
        </div>
        <div
          role="group"
          aria-label="Legenda Gantt chart"
          className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted"
        >
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-4 rounded-[3px] border border-primary/30 bg-primary-soft"
              aria-hidden="true"
            />
            Belum selesai
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-4 rounded-[3px] border border-done/50 bg-done-soft"
              aria-hidden="true"
            />
            Selesai
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-info" aria-hidden="true" />
            Perubahan di rentang SK
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rotate-45 rounded-[1px] bg-brass" aria-hidden="true" />
            Tahun SK
          </span>
        </div>
      </div>

      <div
        role="region"
        aria-label="Gantt chart riwayat bahan ajar per tahun"
        tabIndex={0}
        className="thin-scroll overflow-x-auto"
      >
        <table
          className="gantt-table w-full table-fixed border-separate border-spacing-0 text-left"
          style={{ ["--gantt-years" as string]: yearCount } as React.CSSProperties}
        >
          <caption className="sr-only">
            Gantt chart riwayat bahan ajar per tahun SK. Batang menunjukkan rentang tahun SK tiap
            bahan ajar (hijau bila berstatus Selesai, biru bila belum selesai); belah ketupat
            menandai tahun SK; titik menunjukkan tanggal perubahan riwayat yang terjadi di dalam
            rentang tahun SK.
          </caption>
          <colgroup>
            <col style={{ width: "var(--gantt-left)" }} />
            {model.years.map((year) => (
              <col key={year} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-20 border-b border-r border-line bg-surface-2 px-3 py-2.5 text-left text-xs font-semibold text-muted sm:px-4"
              >
                Bahan Ajar
              </th>
              {model.years.map((year, index) => (
                <th
                  key={year}
                  scope="col"
                  className={cn(
                    "tabular border-b border-line bg-surface-2 px-2 py-2.5 text-center text-xs font-semibold text-muted",
                    index > 0 && "border-l",
                  )}
                >
                  {year}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {model.rows.map((row) => (
              <GanttTableRow
                key={row.record.ID}
                row={row}
                minYear={model.minYear as number}
                maxYear={model.maxYear as number}
                yearCount={yearCount}
                onOpenDetail={onOpenDetail}
              />
            ))}
          </tbody>
        </table>
      </div>

      <p className="border-t border-line bg-surface-2/30 px-4 py-3 text-[11px] leading-relaxed text-muted sm:px-5">
        {model.rows.length} judul diurutkan dari tahun SK paling awal. Batang menunjukkan rentang
        tahun SK tiap bahan ajar (hijau untuk status Selesai, biru untuk status lain), belah ketupat
        menandai tahun SK, dan titik menunjukkan perubahan riwayat yang terjadi di dalam rentang
        tahun SK. Pilih judul untuk membuka detail beserta seluruh riwayat perubahannya.
        {model.undated > 0 ? ` ${model.undated} judul belum memiliki tahun SK yang tercatat.` : ""}
      </p>
    </div>
  )
}
