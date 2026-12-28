import * as React from "react"
import type { BadgeTone } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input, Select } from "@/components/ui/form-controls"
import {
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  Eye,
  FormatListBulleted,
  LibraryBig,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UnfoldLess,
  UnfoldMore,
  ViewTimeline,
  X,
} from "@/components/ui/icon"
import { EmptyState } from "@/components/ui/misc"
import { Pagination, type PageSizeOption } from "@/components/ui/pagination"
import { cn } from "@/lib/cn"
import { downloadCsv, recordsToCsv } from "@/lib/csv"
import { formatPercent, formatRupiah } from "@/lib/format"
import { displayPublished, isPublished, parseSkItems } from "@/lib/normalize"
import { ndTone, progressTone, similarityTone } from "@/lib/status"
import { loadRecordsView, saveRecordsView, type RecordsViewMode } from "@/lib/storage"
import { useToast } from "@/lib/toast"
import { useRecords } from "@/store/records-store"
import { RecordsGantt } from "./RecordsGantt"
import {
  JENIS_OPTIONS,
  ND_OPTIONS,
  PRODI_OPTIONS,
  PROGRESS_OPTIONS,
  SIMILARITY_THRESHOLD,
  type BahanAjar,
  type SkItem,
} from "@/lib/types"

type SortValue =
  | "updated-desc"
  | "judul-asc"
  | "judul-desc"
  | "selesai-desc"
  | "selesai-asc"
  | "similarity-desc"
  | "similarity-asc"
  | "honor-desc"
  | "honor-asc"

const SORT_OPTIONS: { value: SortValue; label: string }[] = [
  { value: "updated-desc", label: "Terakhir diperbarui" },
  { value: "judul-asc", label: "Judul A-Z" },
  { value: "judul-desc", label: "Judul Z-A" },
  { value: "selesai-desc", label: "Penyelesaian tertinggi" },
  { value: "selesai-asc", label: "Penyelesaian terendah" },
  { value: "similarity-desc", label: "Kemiripan tertinggi" },
  { value: "similarity-asc", label: "Kemiripan terendah" },
  { value: "honor-desc", label: "Honor tertinggi" },
  { value: "honor-asc", label: "Honor terendah" },
]

const PAGE_SIZE_OPTIONS: PageSizeOption[] = [10, 25, 50, "all"]

/** Tinggi & ukuran teks kontrol toolbar dibuat ringkas mengikuti desain acuan. */
const COMPACT_SELECT_CLASS =
  "min-w-0 [&_select]:h-9 [&_select]:rounded-lg [&_select]:py-0 [&_select]:pr-8 [&_select]:pl-2.5 [&_select]:text-xs"

const ROW_ACTION_CLASS =
  "flex size-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink"

const CHIP_TONE: Record<BadgeTone, string> = {
  neutral: "bg-surface-2 text-ink-soft",
  primary: "bg-primary-soft text-primary",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
  brass: "bg-brass-soft text-brass",
}

function Chip({
  tone = "neutral",
  className,
  children,
  ...props
}: React.ComponentProps<"span"> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "tabular inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] leading-4 font-semibold whitespace-nowrap",
        CHIP_TONE[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  )
}

function buildOptions(canonical: readonly string[], values: string[]): string[] {
  const extras = Array.from(
    new Set(values.map((value) => value.trim()).filter((value) => value && !canonical.includes(value))),
  ).sort((a, b) => a.localeCompare(b, "id-ID"))
  return [...canonical, ...extras]
}

function compareText(a: string, b: string): number {
  return a.localeCompare(b, "id-ID", { numeric: true, sensitivity: "base" })
}

function timeOf(value: string): number {
  const time = new Date(value).getTime()
  return Number.isNaN(time) ? 0 : time
}

function sortRecords(list: BahanAjar[], sort: SortValue): BahanAjar[] {
  const sorted = [...list]
  sorted.sort((a, b) => {
    let diff = 0
    switch (sort) {
      case "updated-desc":
        diff = timeOf(b.UPDATED_AT) - timeOf(a.UPDATED_AT)
        break
      case "judul-asc":
        diff = compareText(a.JUDUL, b.JUDUL)
        break
      case "judul-desc":
        diff = compareText(b.JUDUL, a.JUDUL)
        break
      case "selesai-desc":
        diff = b.PERSENTASE_PENYELESAIAN - a.PERSENTASE_PENYELESAIAN
        break
      case "selesai-asc":
        diff = a.PERSENTASE_PENYELESAIAN - b.PERSENTASE_PENYELESAIAN
        break
      case "similarity-desc":
        diff = b.SIMILARITY - a.SIMILARITY
        break
      case "similarity-asc":
        diff = a.SIMILARITY - b.SIMILARITY
        break
      case "honor-desc":
        diff = b.TOTAL_HONOR - a.TOTAL_HONOR
        break
      case "honor-asc":
        diff = a.TOTAL_HONOR - b.TOTAL_HONOR
        break
    }
    if (diff !== 0) return diff
    const byTitle = compareText(a.JUDUL, b.JUDUL)
    if (byTitle !== 0) return byTitle
    return compareText(a.ID, b.ID)
  })
  return sorted
}

function prodiList(value: string): string[] {
  return Array.from(new Set(value.split(",").map((part) => part.trim()).filter(Boolean)))
}

/** Daftar SK yang valid (tahun atau tautan terisi), urut tahun terbaru lebih dulu. */
function skItems(raw: string): SkItem[] {
  return parseSkItems(raw)
    .filter((item) => item.year.trim() || item.url.trim())
    .sort((a, b) => (Number(b.year.trim()) || 0) - (Number(a.year.trim()) || 0))
}

/** Hanya izinkan http(s) atau tautan domain tanpa skema; selain itu tidak dijadikan tautan. */
function skHref(url: string): string | null {
  const value = url.trim()
  if (!value) return null
  if (/^https?:\/\//i.test(value)) return value
  if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(value)) return `https://${value}`
  return null
}

interface Stats {
  total: number
  done: number
  inProgress: number
  avg: number
}

function computeStats(records: BahanAjar[]): Stats {
  let done = 0
  let inProgress = 0
  let sum = 0
  for (const record of records) {
    const pct = Number.isFinite(record.PERSENTASE_PENYELESAIAN) ? record.PERSENTASE_PENYELESAIAN : 0
    sum += pct
    if (pct >= 100) done += 1
    else if (pct > 0) inProgress += 1
  }
  return {
    total: records.length,
    done,
    inProgress,
    avg: records.length ? Math.round(sum / records.length) : 0,
  }
}

/** Warna chip persentase penyelesaian: selesai (primer), belum mulai (hijau), lainnya (kuning). */
function progressChipTone(pct: number): BadgeTone {
  if (!Number.isFinite(pct)) return "neutral"
  if (pct >= 100) return "primary"
  if (pct <= 0) return "ok"
  return "warn"
}

function KpiCell({
  label,
  value,
  suffix,
  valueClassName,
  className,
}: {
  label: string
  value: React.ReactNode
  suffix: string
  valueClassName?: string
  className?: string
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5 p-4 sm:p-5", className)}>
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span
          className={cn(
            "tabular font-display text-[1.75rem] leading-none font-bold tracking-[-0.01em] text-ink sm:text-[2rem]",
            valueClassName,
          )}
        >
          {value}
        </span>
        <span className="text-xs text-muted">{suffix}</span>
      </p>
    </div>
  )
}

function SimValue({ value }: { value: number }) {
  const tone = similarityTone(value, SIMILARITY_THRESHOLD)
  const text = formatPercent(value)
  if (tone === "neutral") {
    return <span className="tabular text-xs text-ink">{text}</span>
  }
  return <Chip tone={tone}>{text}</Chip>
}

function SkLink({ sk }: { sk: SkItem }) {
  const href = skHref(sk.url)
  const label = sk.year.trim() ? `SK ${sk.year.trim()}` : "Lihat SK"
  if (!href) {
    return (
      <span
        className="font-mono text-[11px] text-muted"
        title={sk.url.trim() ? `Tautan SK tidak dapat dibuka: ${sk.url.trim()}` : undefined}
      >
        {label}
      </span>
    )
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={`Buka ${label}${sk.url.trim() ? `: ${sk.url.trim()}` : ""}`}
      className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-primary transition-colors hover:underline"
    >
      <span>{label}</span>
      <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
    </a>
  )
}

function TerbitInfo({ record, stacked = false }: { record: BahanAjar; stacked?: boolean }) {
  const items = skItems(record.DAFTAR_SK)
  const published = isPublished(record.SUDAH_TERBIT)
  const publishedText = displayPublished(record.SUDAH_TERBIT)
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-2 gap-y-1",
        stacked && "flex-col items-start gap-y-1",
      )}
    >
      <span
        className={cn(
          "text-xs",
          published ? "font-medium text-ink" : "text-muted",
        )}
        title={publishedText}
      >
        {publishedText}
      </span>
      {items.length > 0 && (
        <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
          {items.map((sk, index) => (
            <SkLink key={`${sk.year}-${sk.url}-${index}`} sk={sk} />
          ))}
        </span>
      )}
    </div>
  )
}

function RecordDetailGrid({ record }: { record: BahanAjar }) {
  const external = record.TIM_EKSTERNAL_BPPK.trim()
  const prodiItems = prodiList(record.PRODI)
  const penyusunList = record.TIM_PENYUSUN.split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  const catatan = record.CATATAN.trim()
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-3 border-l-2 border-primary pl-4 md:grid-cols-12">
      <div className="flex min-w-0 flex-col gap-1 md:col-span-2">
        <span className="text-[11px] font-medium text-muted">Jenis</span>
        <span className="text-xs leading-relaxed text-ink">
          {record.JENIS_BAHAN_AJAR || "Tanpa jenis"}
        </span>
        {prodiItems.length > 0 && (
          <span className="text-[11px] leading-relaxed text-muted">{prodiItems.join(", ")}</span>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-1 md:col-span-4">
        <span className="text-[11px] font-medium text-muted">Penyusun</span>
        <span className="text-xs leading-relaxed break-words text-ink">
          {penyusunList.length > 0 ? penyusunList.join(", ") : <span className="text-muted">—</span>}
        </span>
      </div>
      <div className="flex min-w-0 flex-col gap-1 md:col-span-3">
        <span className="text-[11px] font-medium text-muted">Status &amp; ND Honor</span>
        <span className="text-xs leading-relaxed break-words text-ink">
          {record.PROGRESS_PENULISAN || "Belum diisi"} · ND {record.ND_KE_KEU || "-"}
          {external && <span className="text-muted"> (Eksternal: {external})</span>}
        </span>
      </div>
      <div className="flex min-w-0 flex-col gap-1 md:col-span-3">
        <span className="text-[11px] font-medium text-muted">Terbit &amp; SK</span>
        <TerbitInfo record={record} />
      </div>
      <div className="flex flex-col gap-1 border-t border-line pt-3 md:col-span-12 md:flex-row md:items-baseline md:gap-3">
        <span className="shrink-0 text-[11px] font-medium text-muted">Catatan</span>
        <span className="min-w-0 text-xs leading-relaxed break-words text-muted">
          {catatan || "—"}
        </span>
      </div>
    </div>
  )
}

interface RecordsViewProps {
  onCreate: () => void
  onOpenDetail: (record: BahanAjar) => void
  onEdit: (record: BahanAjar) => void
  onDelete: (record: BahanAjar) => void
}

export function RecordsView({ onCreate, onOpenDetail, onEdit, onDelete }: RecordsViewProps) {
  const { records, syncing, refresh } = useRecords()
  const toast = useToast()

  const [query, setQuery] = React.useState("")
  const [jenis, setJenis] = React.useState("")
  const [progress, setProgress] = React.useState("")
  const [nd, setNd] = React.useState("")
  const [tahun, setTahun] = React.useState("")
  const [prodi, setProdi] = React.useState("")
  const [sort, setSort] = React.useState<SortValue>("updated-desc")
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState<PageSizeOption>(10)
  const [view, setView] = React.useState<RecordsViewMode>(() => loadRecordsView())
  const [expandedIds, setExpandedIds] = React.useState<ReadonlySet<string>>(() => new Set())
  const [menuOpen, setMenuOpen] = React.useState(false)
  const menuRef = React.useRef<HTMLDivElement | null>(null)
  const menuButtonRef = React.useRef<HTMLButtonElement | null>(null)

  const jenisOptions = React.useMemo(
    () => buildOptions(JENIS_OPTIONS, records.map((record) => record.JENIS_BAHAN_AJAR)),
    [records],
  )
  const progressOptions = React.useMemo(
    () => buildOptions(PROGRESS_OPTIONS, records.map((record) => record.PROGRESS_PENULISAN)),
    [records],
  )
  const ndOptions = React.useMemo(
    () => buildOptions(ND_OPTIONS, records.map((record) => record.ND_KE_KEU)),
    [records],
  )
  const prodiOptions = React.useMemo(() => {
    const extras: string[] = []
    for (const record of records) {
      for (const part of prodiList(record.PRODI)) {
        if (!PRODI_OPTIONS.includes(part as (typeof PRODI_OPTIONS)[number]) && !extras.includes(part)) {
          extras.push(part)
        }
      }
    }
    extras.sort((a, b) => a.localeCompare(b, "id-ID"))
    return [...PRODI_OPTIONS, ...extras]
  }, [records])
  const skYearOptions = React.useMemo(() => {
    const years = new Set<string>()
    for (const record of records) {
      for (const sk of parseSkItems(record.DAFTAR_SK)) {
        const year = sk.year.trim()
        if (year) years.add(year)
      }
    }
    return [...years].sort((a, b) => b.localeCompare(a, "id-ID", { numeric: true }))
  }, [records])

  const filtered = React.useMemo(() => {
    const tokens = query.toLocaleLowerCase("id-ID").trim().split(/\s+/).filter(Boolean)
    return records.filter((record) => {
      if (jenis && record.JENIS_BAHAN_AJAR.trim() !== jenis) return false
      if (progress && record.PROGRESS_PENULISAN.trim() !== progress) return false
      if (nd && record.ND_KE_KEU.trim() !== nd) return false
      if (prodi && !prodiList(record.PRODI).includes(prodi)) return false
      if (tahun) {
        const cocok = parseSkItems(record.DAFTAR_SK).some((sk) => sk.year.trim() === tahun)
        if (!cocok) return false
      }
      if (tokens.length > 0) {
        const skText = parseSkItems(record.DAFTAR_SK)
          .map((sk) => `${sk.year} ${sk.url}`)
          .join(" ")
        const haystack = [
          record.JUDUL,
          record.JENIS_BAHAN_AJAR,
          record.PRODI,
          record.PROGRESS_PENULISAN,
          record.ND_KE_KEU,
          record.SUDAH_TERBIT,
          record.TIM_PENYUSUN,
          record.TIM_EKSTERNAL_BPPK,
          record.CATATAN,
          record.ID,
          skText,
        ]
          .join(" \n ")
          .toLocaleLowerCase("id-ID")
        if (!tokens.every((token) => haystack.includes(token))) return false
      }
      return true
    })
  }, [records, query, jenis, progress, nd, tahun, prodi])

  // Ringkasan statistik mengikuti data hasil pencarian & filter yang sedang berlaku.
  const stats = React.useMemo(() => computeStats(filtered), [filtered])

  const sorted = React.useMemo(() => sortRecords(filtered, sort), [filtered, sort])

  React.useEffect(() => {
    setPage(1)
  }, [query, jenis, progress, nd, tahun, prodi, sort, pageSize])

  const totalItems = sorted.length
  const itemsPerPage = pageSize === "all" ? Math.max(1, totalItems) : pageSize
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage))
  const currentPage = Math.min(page, totalPages)
  const startIndex = (currentPage - 1) * itemsPerPage
  const pageItems = sorted.slice(startIndex, startIndex + itemsPerPage)
  const rangeStart = totalItems === 0 ? 0 : startIndex + 1
  const rangeEnd = Math.min(totalItems, startIndex + itemsPerPage)

  const hasActiveFilters = Boolean(query || jenis || progress || nd || tahun || prodi)

  React.useEffect(() => {
    if (!menuOpen) return
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node | null
      if (!target) return
      if (menuRef.current?.contains(target) || menuButtonRef.current?.contains(target)) return
      setMenuOpen(false)
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false)
        menuButtonRef.current?.focus()
      }
    }
    document.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [menuOpen])

  /** Ganti tampilan (Daftar ↔ Gantt) dan simpan pilihan di perangkat ini. */
  function changeView(mode: RecordsViewMode) {
    setMenuOpen(false)
    setView(mode)
    saveRecordsView(mode)
  }

  function resetFilters() {
    setQuery("")
    setJenis("")
    setProgress("")
    setNd("")
    setTahun("")
    setProdi("")
    setSort("updated-desc")
  }

  function toggleRow(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function expandPageRows() {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      for (const record of pageItems) next.add(record.ID)
      return next
    })
    setMenuOpen(false)
  }

  function collapsePageRows() {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      for (const record of pageItems) next.delete(record.ID)
      return next
    })
    setMenuOpen(false)
  }

  async function handleRefresh() {
    const ok = await refresh()
    if (ok) {
      toast.success("Data tersinkron", "Data terbaru sudah dimuat dari Google Sheets.")
    } else {
      toast.error("Sinkronisasi gagal", "Periksa koneksi internet lalu coba lagi.")
    }
  }

  function handleExport() {
    if (sorted.length === 0) return
    const date = new Date().toISOString().slice(0, 10)
    downloadCsv(`bahan-ajar-${date}.csv`, recordsToCsv(sorted))
    toast.success("CSV diunduh", `${sorted.length} data diekspor sesuai filter dan urutan saat ini.`)
  }

  return (
    <div className="mx-auto w-full max-w-7xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h1 className="font-display text-[1.6rem] leading-tight font-bold tracking-[-0.02em] text-ink sm:text-[1.8rem]">
          Monitoring Bahan Ajar
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Pilih tampilan bahan ajar"
            className="inline-flex h-9 items-center rounded-lg border border-line bg-surface p-0.5"
          >
            <button
              type="button"
              onClick={() => changeView("list")}
              aria-pressed={view === "list"}
              title="Tampilan daftar: tabel di layar lebar dan kartu di layar kecil"
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-semibold transition-colors",
                view === "list"
                  ? "bg-primary-soft text-primary"
                  : "text-muted hover:bg-surface-2 hover:text-ink",
              )}
            >
              <FormatListBulleted className="size-4" aria-hidden="true" />
              Daftar
            </button>
            <button
              type="button"
              onClick={() => changeView("gantt")}
              aria-pressed={view === "gantt"}
              title="Tampilan Gantt chart: rentang tahun riwayat & SK tiap bahan ajar"
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-semibold transition-colors",
                view === "gantt"
                  ? "bg-primary-soft text-primary"
                  : "text-muted hover:bg-surface-2 hover:text-ink",
              )}
            >
              <ViewTimeline className="size-4" aria-hidden="true" />
              Gantt
            </button>
          </div>
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={syncing}
            aria-label="Sinkronkan ulang"
            title="Sinkronkan ulang"
            className="inline-flex size-9 items-center justify-center rounded-lg border border-line bg-surface text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink disabled:pointer-events-none disabled:opacity-50"
          >
            <RefreshCw className={cn("size-4", syncing && "animate-spin")} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={sorted.length === 0}
            title="Ekspor hasil filter sebagai CSV"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-3.5 text-[13px] font-semibold text-ink transition-colors hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-50"
          >
            <Download className="size-4" aria-hidden="true" />
            Ekspor CSV
          </button>
          <button
            type="button"
            onClick={onCreate}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-3.5 text-[13px] font-semibold text-on-primary transition-colors hover:bg-primary-hover"
          >
            <Plus className="size-4" aria-hidden="true" />
            Tambah bahan ajar
          </button>
        </div>
      </div>

      {records.length > 0 && (
        <section
          aria-label="Ringkasan statistik"
          className="animate-rise mb-5 grid grid-cols-2 overflow-hidden rounded-xl border border-line bg-surface lg:grid-cols-4"
        >
          <KpiCell
            label="Total bahan ajar"
            value={stats.total}
            suffix="terdaftar"
            className="border-b border-line lg:border-r lg:border-b-0"
          />
          <KpiCell
            label="Selesai 100%"
            value={stats.done}
            suffix={`dari ${stats.total} total`}
            valueClassName="text-primary"
            className="border-b border-l border-line lg:border-r lg:border-b-0 lg:border-l-0"
          />
          <KpiCell
            label="Dalam proses"
            value={stats.inProgress}
            suffix="sedang berjalan"
            className="lg:border-r"
          />
          <KpiCell
            label="Rata-rata progres"
            value={formatPercent(stats.avg)}
            suffix="penyelesaian"
            className="border-l border-line lg:border-l-0"
          />
        </section>
      )}

      {records.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface">
          <EmptyState
            icon={<LibraryBig className="size-5" aria-hidden="true" />}
            title="Belum ada bahan ajar"
            description="Database masih kosong. Tambahkan judul pertama untuk mulai memantau penyusunannya."
            action={
              <Button onClick={onCreate}>
                <Plus className="size-4" aria-hidden="true" />
                Tambah bahan ajar
              </Button>
            }
          />
        </div>
      ) : (
        <section aria-label="Daftar bahan ajar" className="rounded-xl border border-line bg-surface">
          {/* Toolbar: baris utama (cari, filter, Detail) dan baris kedua (prodi, urutan, status filter) */}
          <div className="flex flex-col gap-2 border-b border-line p-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full min-w-0 [&_input]:h-9 [&_input]:rounded-lg [&_input]:pr-8 [&_input]:pl-8 [&_input]:text-xs sm:w-[240px] sm:shrink-0">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Cari judul, prodi, penyusun..."
                  aria-label="Cari bahan ajar"
                  autoComplete="off"
                  className="[&::-webkit-search-cancel-button]:hidden"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Hapus pencarian"
                    className="absolute top-1/2 right-1 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="grid w-full grid-cols-1 items-center gap-2 min-[400px]:grid-cols-2 sm:contents">
                <Select
                  aria-label="Filter jenis bahan ajar"
                  value={jenis}
                  onChange={(event) => setJenis(event.target.value)}
                  wrapperClassName={cn(COMPACT_SELECT_CLASS, "sm:w-[116px]")}
                >
                  <option value="">Semua jenis</option>
                  {jenisOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </Select>
                <Select
                  aria-label="Filter progress penulisan"
                  value={progress}
                  onChange={(event) => setProgress(event.target.value)}
                  wrapperClassName={cn(COMPACT_SELECT_CLASS, "sm:w-[140px]")}
                >
                  <option value="">Semua progress</option>
                  {progressOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </Select>
                <Select
                  aria-label="Filter ND ke KEU"
                  value={nd}
                  onChange={(event) => setNd(event.target.value)}
                  wrapperClassName={cn(COMPACT_SELECT_CLASS, "sm:w-[108px]")}
                >
                  <option value="">Semua ND</option>
                  {ndOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </Select>
                <Select
                  aria-label="Filter tahun SK"
                  value={tahun}
                  onChange={(event) => setTahun(event.target.value)}
                  wrapperClassName={cn(COMPACT_SELECT_CLASS, "sm:w-[142px]")}
                >
                  <option value="">Semua tahun SK</option>
                  {skYearOptions.map((option) => (
                    <option key={option} value={option}>
                      SK {option}
                    </option>
                  ))}
                </Select>
              </div>

              {view === "list" && (
                <div className="relative w-full sm:ml-auto sm:w-auto">
                  <button
                    ref={menuButtonRef}
                    type="button"
                    onClick={() => setMenuOpen((open) => !open)}
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-ink transition-colors hover:bg-surface-2 sm:w-auto sm:justify-start"
                  >
                    <UnfoldMore className="size-4 text-muted" aria-hidden="true" />
                    <span>Detail</span>
                    <ChevronDown className="size-4 text-muted" aria-hidden="true" />
                  </button>
                  {menuOpen && (
                    <div
                      ref={menuRef}
                      role="menu"
                      aria-label="Aksi detail"
                      className="absolute inset-x-0 z-20 mt-1 flex flex-col rounded-lg border border-line bg-surface py-1 shadow-card sm:right-0 sm:left-auto sm:w-52"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={expandPageRows}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-ink transition-colors hover:bg-surface-2"
                      >
                        <UnfoldMore className="size-4 text-muted" aria-hidden="true" />
                        Buka semua detail
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={collapsePageRows}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-ink transition-colors hover:bg-surface-2"
                      >
                        <UnfoldLess className="size-4 text-muted" aria-hidden="true" />
                        Tutup semua detail
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                aria-label="Filter prodi"
                value={prodi}
                onChange={(event) => setProdi(event.target.value)}
                wrapperClassName={cn(
                  COMPACT_SELECT_CLASS,
                  view === "gantt"
                    ? "w-full sm:w-[120px]"
                    : "w-full min-[400px]:w-[calc(50%-0.25rem)] sm:w-[120px]",
                )}
              >
                <option value="">Semua prodi</option>
                {prodiOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
              {view === "list" && (
                <Select
                  aria-label="Urutkan data"
                  value={sort}
                  onChange={(event) => setSort(event.target.value as SortValue)}
                  wrapperClassName={cn(
                    COMPACT_SELECT_CLASS,
                    "w-full min-[400px]:w-[calc(50%-0.25rem)] sm:w-[156px]",
                  )}
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              )}
              {hasActiveFilters && (
                <div className="flex w-full flex-wrap items-center justify-between gap-2 text-xs text-muted sm:ml-auto sm:w-auto">
                  <span className="tabular">
                    <span className="font-semibold text-ink-soft">{sorted.length}</span> dari{" "}
                    <span className="font-semibold text-ink-soft">{records.length}</span> judul
                    cocok dengan filter.
                  </span>
                  {sorted.length > 0 && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex items-center gap-1 rounded font-semibold text-primary transition-colors hover:text-primary-hover"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                      Reset filter
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {sorted.length === 0 ? (
            <EmptyState
              compact
              icon={<Search className="size-5" aria-hidden="true" />}
              title="Tidak ada yang cocok"
              description="Tidak ada bahan ajar yang sesuai dengan pencarian atau filter yang dipilih."
              action={
                <Button variant="secondary" onClick={resetFilters}>
                  Reset filter
                </Button>
              }
            />
          ) : view === "gantt" ? (
            <RecordsGantt records={filtered} onOpenDetail={onOpenDetail} />
          ) : (
            <>
              {/* Tabel untuk layar lebar */}
              <div className="hidden overflow-x-auto xl:block">
                <table className="w-full min-w-[900px] table-fixed border-collapse text-left">
                  <colgroup>
                    <col className="w-10" />
                    <col className="w-10" />
                    <col />
                    <col className="w-[76px]" />
                    <col className="w-[148px]" />
                    <col className="w-[150px]" />
                    <col className="w-28" />
                  </colgroup>
                  <thead>
                    <tr className="border-b border-line bg-surface-2/60">
                      <th scope="col" aria-label="Buka detail" className="py-2.5 pr-1 pl-4" />
                      <th scope="col" className="tabular px-2 py-2.5 text-center text-xs font-medium text-muted">
                        #
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-xs font-medium text-muted">
                        Bahan Ajar
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right text-xs font-medium text-muted">
                        Sim.
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-xs font-medium text-muted">
                        Progres
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-xs font-medium text-muted">
                        Total Honor
                      </th>
                      <th scope="col" className="py-2.5 pr-4 pl-2 text-right text-xs font-medium text-muted">
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line text-xs">
                    {pageItems.map((record, index) => {
                      const title = record.JUDUL || "(Tanpa judul)"
                      const rowNumber = startIndex + index + 1
                      const expanded = expandedIds.has(record.ID)
                      const detailId = `ba-detail-${record.ID}`
                      const ndValue = record.ND_KE_KEU.trim()
                      return (
                        <React.Fragment key={record.ID}>
                          <tr
                            data-row-id={record.ID}
                            className="main-row align-middle transition-colors hover:bg-surface-2/40"
                          >
                            <td className="py-2.5 pr-1 pl-4 align-middle">
                              <button
                                type="button"
                                onClick={() => toggleRow(record.ID)}
                                aria-expanded={expanded}
                                aria-controls={detailId}
                                aria-label={
                                  expanded
                                    ? `Tutup detail baris ${rowNumber}`
                                    : `Buka detail baris ${rowNumber}`
                                }
                                title={expanded ? "Tutup detail" : "Buka detail"}
                                className={ROW_ACTION_CLASS}
                              >
                                {expanded ? (
                                  <ChevronDown className="size-4.5" aria-hidden="true" />
                                ) : (
                                  <ChevronRight className="size-4.5" aria-hidden="true" />
                                )}
                              </button>
                            </td>
                            <td className="tabular px-2 py-2.5 text-center align-middle text-xs font-medium text-muted">
                              {rowNumber}
                            </td>
                            <td className="px-4 py-2.5 align-middle">
                              <button
                                type="button"
                                onClick={() => onOpenDetail(record)}
                                title="Lihat detail"
                                className="group block max-w-full text-left"
                              >
                                <span className="line-clamp-2 text-[13px] leading-[18px] font-semibold text-ink transition-colors group-hover:text-primary">
                                  {title}
                                </span>
                              </button>
                            </td>
                            <td className="px-4 py-2.5 text-right align-middle">
                              <SimValue value={record.SIMILARITY} />
                            </td>
                            <td className="px-4 py-2.5 align-middle">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Chip tone={progressChipTone(record.PERSENTASE_PENYELESAIAN)}>
                                  {formatPercent(record.PERSENTASE_PENYELESAIAN)}
                                </Chip>
                                {ndValue.toLowerCase() === "belum" && (
                                  <Chip tone="danger">ND {ndValue}</Chip>
                                )}
                              </div>
                            </td>
                            <td className="tabular px-4 py-2.5 align-middle text-[13px] font-semibold whitespace-nowrap text-ink">
                              {formatRupiah(record.TOTAL_HONOR)}
                            </td>
                            <td className="py-2.5 pr-4 pl-2 align-middle">
                              <div className="flex items-center justify-end gap-0.5">
                                <button
                                  type="button"
                                  onClick={() => onOpenDetail(record)}
                                  aria-label={`Lihat detail ${title}`}
                                  title="Lihat detail"
                                  className={ROW_ACTION_CLASS}
                                >
                                  <Eye className="size-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onEdit(record)}
                                  aria-label={`Edit ${title}`}
                                  title="Edit"
                                  className={ROW_ACTION_CLASS}
                                >
                                  <Pencil className="size-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDelete(record)}
                                  aria-label={`Hapus ${title}`}
                                  title="Hapus"
                                  className={cn(
                                    ROW_ACTION_CLASS,
                                    "hover:bg-danger-soft hover:text-danger",
                                  )}
                                >
                                  <Trash2 className="size-4" aria-hidden="true" />
                                </button>
                              </div>
                            </td>
                          </tr>
                          <tr
                            id={detailId}
                            data-detail-for={record.ID}
                            className="detail-row bg-surface-2/45"
                            hidden={!expanded}
                          >
                            <td colSpan={7} className="py-4 pr-5 pl-20">
                              <RecordDetailGrid record={record} />
                            </td>
                          </tr>
                        </React.Fragment>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Kartu untuk layar kecil dan tablet */}
              <ul className="flex flex-col gap-3 p-4 sm:p-5 xl:hidden">
                {pageItems.map((record, index) => {
                  const title = record.JUDUL || "(Tanpa judul)"
                  const rowNumber = startIndex + index + 1
                  const prodiItems = prodiList(record.PRODI)
                  const penyusun = record.TIM_PENYUSUN.split(/\r?\n/)[0]?.trim() ?? ""
                  const catatan = record.CATATAN.trim()
                  const external = record.TIM_EKSTERNAL_BPPK.trim()
                  return (
                    <li key={record.ID} className="rounded-xl border border-line bg-surface p-4">
                      <div className="flex items-start gap-3">
                        <span className="tabular mt-0.5 w-5 shrink-0 text-xs font-medium text-muted">
                          {rowNumber}
                        </span>
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => onOpenDetail(record)}
                            className="group block w-full text-left"
                          >
                            <span className="line-clamp-2 text-sm leading-snug font-semibold text-ink transition-colors group-hover:text-primary">
                              {title}
                            </span>
                          </button>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1">
                            <Chip tone="primary">{record.JENIS_BAHAN_AJAR || "Tanpa jenis"}</Chip>
                            {prodiItems.map((part) => (
                              <Chip key={part} tone="neutral">
                                {part}
                              </Chip>
                            ))}
                          </div>
                          {penyusun && (
                            <p className="mt-1.5 truncate text-xs text-muted" title={record.TIM_PENYUSUN}>
                              Penyusun:{" "}
                              <span className="font-medium text-ink-soft">{penyusun}</span>
                            </p>
                          )}
                        </div>
                        <span className="mt-0.5 shrink-0">
                          <SimValue value={record.SIMILARITY} />
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <Chip tone={progressChipTone(record.PERSENTASE_PENYELESAIAN)}>
                          {formatPercent(record.PERSENTASE_PENYELESAIAN)}
                        </Chip>
                        <Chip tone={progressTone(record.PROGRESS_PENULISAN)}>
                          {record.PROGRESS_PENULISAN || "Belum diisi"}
                        </Chip>
                        <Chip tone={ndTone(record.ND_KE_KEU)}>
                          ND: {record.ND_KE_KEU || "-"}
                        </Chip>
                      </div>

                      <dl className="mt-3.5 grid grid-cols-2 gap-x-3 gap-y-3 border-t border-line pt-3.5 text-xs">
                        <div className="min-w-0">
                          <dt className="text-muted">Total honor</dt>
                          <dd className="tabular mt-0.5 text-[13px] font-semibold text-ink">
                            {formatRupiah(record.TOTAL_HONOR)}
                          </dd>
                          {external && (
                            <dd
                              className="mt-0.5 truncate text-[11px] text-muted"
                              title={external}
                            >
                              Eksternal: {external}
                            </dd>
                          )}
                        </div>
                        <div className="min-w-0">
                          <dt className="text-muted">Terbit &amp; SK</dt>
                          <dd className="mt-1">
                            <TerbitInfo record={record} stacked />
                          </dd>
                        </div>
                        {catatan && (
                          <div className="col-span-2 min-w-0">
                            <dt className="text-muted">Catatan</dt>
                            <dd
                              className="mt-0.5 line-clamp-2 leading-relaxed break-words text-ink-soft"
                              title={catatan}
                            >
                              {catatan}
                            </dd>
                          </div>
                        )}
                      </dl>

                      <div className="mt-3.5 flex flex-wrap items-center justify-end gap-1 border-t border-line pt-3">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onOpenDetail(record)}
                          aria-label={`Lihat detail ${title}`}
                        >
                          <Eye className="size-3.5" aria-hidden="true" />
                          Detail
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onEdit(record)}
                          aria-label={`Edit ${title}`}
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onDelete(record)}
                          aria-label={`Hapus ${title}`}
                          className="text-danger hover:bg-danger-soft hover:text-danger"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                          Hapus
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>

              <div className="border-t border-line px-4 pb-1 sm:px-5">
                <Pagination
                  page={currentPage}
                  totalPages={totalPages}
                  totalItems={totalItems}
                  rangeStart={rangeStart}
                  rangeEnd={rangeEnd}
                  onPageChange={setPage}
                  pageSize={pageSize}
                  pageSizeOptions={PAGE_SIZE_OPTIONS}
                  onPageSizeChange={(size) => setPageSize(size)}
                />
              </div>
            </>
          )}
        </section>
      )}
    </div>
  )
}
