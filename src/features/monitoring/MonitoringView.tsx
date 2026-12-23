import * as React from "react"
import {
  ArrowBack,
  ArrowDownward,
  ArrowUpward,
  CircleAlert,
  CircleCheck,
  Eye,
  ExternalLink,
  FolderOpen,
  FormatListBulleted,
  Gavel,
  LibraryBig,
  ReceiptLong,
  RefreshCw,
  Search,
  TaskAlt,
  UnfoldMore,
  X,
} from "@/components/ui/icon"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input, Select } from "@/components/ui/form-controls"
import { EmptyState, InlineAlert, PANEL_CLASS, PageHeader } from "@/components/ui/misc"
import { Pagination, type PageSizeOption } from "@/components/ui/pagination"
import { cn } from "@/lib/cn"
import { formatRupiah, relativeTime } from "@/lib/format"
import {
  MONITORING_SORT_OPTIONS,
  buildMonitoring,
  defaultSortDirection,
  filterMonitoring,
  monitoringStats,
  skHref,
  skLabel,
  sortMonitoring,
  totalHonorDibayar,
  type MonitoringSortKey,
  type MonitoringSortState,
  type MonitoringSummary,
} from "@/lib/monitoring"
import { ndTone, progressTone } from "@/lib/status"
import { useToast } from "@/lib/toast"
import type { SkItem } from "@/lib/types"
import { useChecklists } from "@/store/checklist-store"
import { useHonors } from "@/store/honor-store"
import { useRecords } from "@/store/records-store"
import { MonitoringDetail } from "./MonitoringDetail"

const PAGE_SIZE_OPTIONS: PageSizeOption[] = [10, 25, 50, "all"]

function SummaryCard({
  label,
  value,
  sub,
  icon,
  toneClass,
}: {
  label: string
  value: React.ReactNode
  sub: string
  icon: React.ReactNode
  toneClass: string
}) {
  return (
    <div className={cn(PANEL_CLASS, "p-4 sm:p-5")}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted">{label}</p>
        <span
          className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", toneClass)}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
      <p className="tabular font-display mt-3 text-[1.7rem] leading-none font-semibold text-ink">
        {value}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-muted">{sub}</p>
    </div>
  )
}

function SkLinks({ items }: { items: readonly SkItem[] }) {
  if (items.length === 0) return <span className="text-xs text-muted">Belum ada SK</span>
  return (
    <div className="flex flex-col items-start gap-1">
      {items.map((sk, index) => {
        const href = skHref(sk.url)
        const label = skLabel(sk)
        const url = sk.url.trim()
        if (!href) {
          return (
            <Badge
              key={`${sk.year}-${index}`}
              tone="neutral"
              title={url ? `Tautan SK tidak dapat dibuka: ${url}` : "Tautan SK belum diisi"}
            >
              {label}
            </Badge>
          )
        }
        return (
          <a
            key={`${sk.year}-${index}`}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            title={`Buka ${label}${url ? `: ${url}` : ""}`}
            className="inline-flex max-w-full rounded-full transition-opacity hover:opacity-80"
          >
            <Badge tone="brass" className="max-w-full">
              <span className="truncate">{label}</span>
              <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
            </Badge>
          </a>
        )
      })}
    </div>
  )
}

function MonitoringCards({
  rows,
  onOpenDetail,
}: {
  rows: MonitoringSummary[]
  onOpenDetail: (row: MonitoringSummary) => void
}) {
  return (
    <ul className="flex flex-col gap-3 p-4 sm:p-5 xl:hidden">
      {rows.map((row) => {
        const record = row.record
        const title = record.JUDUL.trim() || "(Tanpa judul)"
        const nd = row.ndStatus
        const status = record.PROGRESS_PENULISAN.trim()
        return (
          <li key={record.ID} className="rounded-xl border border-line bg-surface p-4">
            <button
              type="button"
              onClick={() => onOpenDetail(row)}
              className="block w-full text-left"
            >
              <span className="line-clamp-2 text-sm leading-snug font-semibold text-ink hover:text-primary">
                {title}
              </span>
            </button>
            {record.PRODI && (
              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                <Badge tone="neutral">{record.PRODI}</Badge>
              </div>
            )}

            <dl className="mt-3.5 grid grid-cols-1 gap-x-3 gap-y-3 border-t border-line pt-3.5 text-xs min-[360px]:grid-cols-2">
              <div className="min-w-0">
                <dt className="text-muted">Status penulisan</dt>
                <dd className="mt-1">
                  <Badge tone={status ? progressTone(status) : "neutral"}>
                    {status || "Belum diisi"}
                  </Badge>
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-muted">ND ke KEU</dt>
                <dd className="mt-1">
                  <Badge tone={nd ? ndTone(nd) : "neutral"}>{nd || "Belum diisi"}</Badge>
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-muted">Persekot</dt>
                <dd className="mt-1">
                  <Badge tone="brass">Segera</Badge>
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-muted">SK semua tahun</dt>
                <dd className="mt-1.5">
                  <SkLinks items={row.skItems} />
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-muted">Daftar checklist</dt>
                <dd className="mt-1.5 flex min-h-5 items-center leading-relaxed text-ink-soft">
                  {row.checklists.length > 0 ? (
                    <span
                      className="inline-flex items-center text-ok"
                      title={`${row.checklists.length} dokumen checklist`}
                    >
                      <CircleCheck className="size-5" aria-hidden="true" />
                      <span className="sr-only">{row.checklists.length} dokumen checklist</span>
                    </span>
                  ) : (
                    <span className="text-muted" title="Belum ada checklist">
                      -
                    </span>
                  )}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-muted">Daftar honor</dt>
                <dd className="mt-1.5 flex min-h-5 items-center leading-relaxed text-ink-soft">
                  {row.honors.length > 0 ? (
                    <span
                      className="inline-flex items-center text-ok"
                      title={`${row.honors.length} dokumen honor · Dibayar ${formatRupiah(totalHonorDibayar(row.honors))}`}
                    >
                      <CircleCheck className="size-5" aria-hidden="true" />
                      <span className="sr-only">
                        {row.honors.length} dokumen honor · Dibayar{" "}
                        {formatRupiah(totalHonorDibayar(row.honors))}
                      </span>
                    </span>
                  ) : (
                    <span className="text-muted" title="Belum ada daftar honor">
                      -
                    </span>
                  )}
                </dd>
              </div>
            </dl>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => onOpenDetail(row)}
              aria-label={`Lihat dokumen ${title}`}
              className="mt-3.5 w-full"
            >
              <FolderOpen className="size-4" aria-hidden="true" />
              Lihat dokumen
            </Button>
          </li>
        )
      })}
    </ul>
  )
}

function ChecklistCell({ row }: { row: MonitoringSummary }) {
  if (row.checklists.length === 0) {
    return (
      <span className="text-xs text-muted" title="Belum ada checklist">
        -
      </span>
    )
  }
  const latest = row.checklists[0]
  const updated = relativeTime(latest.UPDATED_AT || latest.CREATED_AT)
  const info = `${row.checklists.length} dokumen checklist · Diperbarui ${updated}`
  return (
    <span className="inline-flex items-center text-ok" title={info}>
      <CircleCheck className="size-5" aria-hidden="true" />
      <span className="sr-only">{info}</span>
    </span>
  )
}

function HonorCell({ row }: { row: MonitoringSummary }) {
  if (row.honors.length === 0) {
    return (
      <span className="text-xs text-muted" title="Belum ada daftar honor">
        -
      </span>
    )
  }
  const total = totalHonorDibayar(row.honors)
  const info = `${row.honors.length} dokumen honor · Dibayar ${formatRupiah(total)}`
  return (
    <span className="inline-flex items-center text-ok" title={info}>
      <CircleCheck className="size-5" aria-hidden="true" />
      <span className="sr-only">{info}</span>
    </span>
  )
}

function SortableHeader({
  label,
  sortKey,
  sort,
  onSort,
  title,
  className,
}: {
  label: string
  sortKey: MonitoringSortKey
  sort: MonitoringSortState
  onSort: (key: MonitoringSortKey) => void
  title: string
  className?: string
}) {
  const active = sort.key === sortKey
  const ariaSort = active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"
  const SortIcon = active ? (sort.dir === "asc" ? ArrowUpward : ArrowDownward) : UnfoldMore
  return (
    <th scope="col" aria-sort={ariaSort} className={cn("py-2.5 font-medium", className ?? "px-3")}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        title={title}
        className={cn(
          "group -mx-1 inline-flex max-w-full items-center gap-1 rounded px-1 py-0.5 text-xs font-medium transition-colors hover:text-ink",
          active ? "text-ink" : "text-muted",
        )}
      >
        <span>{label}</span>
        <SortIcon
          className={cn(
            "size-3.5 shrink-0",
            active
              ? "text-primary"
              : "text-muted opacity-50 transition-opacity group-hover:opacity-100",
          )}
          aria-hidden="true"
        />
      </button>
    </th>
  )
}

function MissingMonitoring({ onBack }: { onBack: () => void }) {
  return (
    <div className="animate-rise mx-auto w-full max-w-3xl">
      <div className="mb-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="-ml-2 text-muted hover:text-ink"
        >
          <ArrowBack className="size-4" aria-hidden="true" />
          Kembali ke monitoring dokumen
        </Button>
      </div>
      <div className={PANEL_CLASS}>
        <EmptyState
          icon={<FolderOpen className="size-5" aria-hidden="true" />}
          title="Bahan ajar tidak ditemukan"
          description="Judul yang dipilih sudah tidak ada di database utama. Kembali ke monitoring untuk melihat data terbaru."
          action={<Button onClick={onBack}>Kembali ke monitoring dokumen</Button>}
        />
      </div>
    </div>
  )
}

/**
 * Menu Monitoring: daftar semua judul buku beserta dokumen yang sudah dibuat
 * (ND ke KEU, SK semua tahun, daftar checklist, persekot, daftar honor), dengan
 * pencarian, urutan, paginasi, kartu mobile, dan halaman detail per judul.
 */
export function MonitoringView() {
  const { records, syncing } = useRecords()
  const {
    checklists,
    loading: checklistsLoading,
    error: checklistsError,
    refreshChecklists,
  } = useChecklists()
  const { honors, loading: honorsLoading, error: honorsError, refreshHonors } = useHonors()
  const toast = useToast()

  const [query, setQuery] = React.useState("")
  const [sort, setSort] = React.useState<MonitoringSortState>({ key: "judul", dir: "asc" })
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState<PageSizeOption>(10)
  const [refreshing, setRefreshing] = React.useState(false)
  const [selectedId, setSelectedId] = React.useState<string | null>(null)

  const docsLoading =
    (checklistsLoading && checklists.length === 0) || (honorsLoading && honors.length === 0)

  const rows = React.useMemo(
    () => buildMonitoring(records, checklists, honors),
    [records, checklists, honors],
  )
  const stats = React.useMemo(() => monitoringStats(rows), [rows])
  const filtered = React.useMemo(() => filterMonitoring(rows, query), [rows, query])
  const sorted = React.useMemo(() => sortMonitoring(filtered, sort), [filtered, sort])

  React.useEffect(() => {
    setPage(1)
  }, [query, sort, pageSize])

  const totalItems = sorted.length
  const itemsPerPage = pageSize === "all" ? Math.max(1, totalItems) : pageSize
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage))
  const currentPage = Math.min(page, totalPages)
  const startIndex = (currentPage - 1) * itemsPerPage
  const pageItems = sorted.slice(startIndex, startIndex + itemsPerPage)
  const rangeStart = totalItems === 0 ? 0 : startIndex + 1
  const rangeEnd = Math.min(totalItems, startIndex + itemsPerPage)
  const hasQuery = query.trim().length > 0

  const selectedRow = React.useMemo(
    () => (selectedId ? rows.find((row) => row.record.ID === selectedId) ?? null : null),
    [rows, selectedId],
  )

  // Klik header kolom: kolom baru memakai arah bawaan; kolom yang sama membalik arah.
  const applySort = React.useCallback((key: MonitoringSortKey) => {
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: defaultSortDirection(key) },
    )
  }, [])

  const toggleSortDirection = React.useCallback(() => {
    setSort((prev) => ({ key: prev.key, dir: prev.dir === "asc" ? "desc" : "asc" }))
  }, [])

  const openDetail = React.useCallback((row: MonitoringSummary) => {
    setSelectedId(row.record.ID)
    window.scrollTo(0, 0)
  }, [])

  const backToList = React.useCallback(() => {
    setSelectedId(null)
    window.scrollTo(0, 0)
  }, [])

  const handleRefresh = React.useCallback(async () => {
    if (refreshing) return
    setRefreshing(true)
    const [okChecklist, okHonor] = await Promise.all([refreshChecklists(), refreshHonors()])
    setRefreshing(false)
    if (okChecklist && okHonor) {
      toast.success(
        "Dokumen dimuat ulang",
        "Data checklist dan daftar honor terbaru sudah dimuat dari Google Sheets.",
      )
    } else {
      toast.error("Gagal memuat dokumen", "Periksa koneksi internet lalu coba lagi.")
    }
  }, [refreshing, refreshChecklists, refreshHonors, toast])

  const docErrors = [
    checklistsError ? `Checklist: ${checklistsError}` : "",
    honorsError ? `Honor: ${honorsError}` : "",
  ].filter(Boolean)
  const docErrorText = docErrors.join(" · ")
  const needsBackendUpdate =
    Boolean(docErrorText) && /tidak dikenali oleh server/i.test(docErrorText)

  return (
    <div>
      <div hidden={selectedId !== null}>
        <PageHeader
          title="Monitoring dokumen"
          description="Pantau dokumen yang sudah dibuat untuk setiap judul buku: ND ke KEU, SK semua tahun, daftar checklist, persekot, dan daftar honor."
        />

        {docErrorText && (
          <InlineAlert
            tone="danger"
            className="mb-5"
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void handleRefresh()}
                loading={refreshing}
              >
                Coba lagi
              </Button>
            }
          >
            <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words">
              Gagal memuat dokumen monitoring: {docErrorText}.
              {needsBackendUpdate
                ? " Terapkan ulang appscript-with-deleted-at.txt lalu Deploy > New version agar server mendukung menu checklist dan honor."
                : ""}
            </span>
          </InlineAlert>
        )}

        {records.length > 0 && !docsLoading && (
          <section
            aria-label="Ringkasan dokumen"
            className="animate-rise mb-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5"
          >
            <SummaryCard
              label="Judul buku"
              value={stats.total}
              sub={`${stats.total} judul dipantau`}
              icon={<LibraryBig className="size-4.5" aria-hidden="true" />}
              toneClass="bg-primary-soft text-primary"
            />
            <SummaryCard
              label="ND ke KEU"
              value={stats.ndDone}
              sub={`${stats.ndDone} dari ${stats.total} judul (Kirim / Tanpa Honor)`}
              icon={<ReceiptLong className="size-4.5" aria-hidden="true" />}
              toneClass="bg-info-soft text-info"
            />
            <SummaryCard
              label="SK tersedia"
              value={stats.skReady}
              sub={`${stats.skReady} dari ${stats.total} judul punya SK`}
              icon={<Gavel className="size-4.5" aria-hidden="true" />}
              toneClass="bg-brass-soft text-brass"
            />
            <SummaryCard
              label="Daftar checklist"
              value={stats.checklistReady}
              sub={`${stats.checklistReady} dari ${stats.total} judul punya checklist`}
              icon={<TaskAlt className="size-4.5" aria-hidden="true" />}
              toneClass="bg-ok-soft text-ok"
            />
            <SummaryCard
              label="Daftar honor"
              value={stats.honorReady}
              sub={`${stats.honorReady} dari ${stats.total} judul punya honor`}
              icon={<FormatListBulleted className="size-4.5" aria-hidden="true" />}
              toneClass="bg-warn-soft text-warn"
            />
          </section>
        )}

        <div className={cn(PANEL_CLASS, "overflow-hidden")}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3.5 sm:px-5">
            <div className="flex items-center gap-2">
              <FolderOpen className="size-4.5 text-muted" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-ink">Dokumen per Judul Buku</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="tabular rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-muted">
                {hasQuery
                  ? `${sorted.length} dari ${rows.length} judul`
                  : `${rows.length} total judul`}
              </span>
              <Button
                variant="secondary"
                size="icon"
                onClick={() => void handleRefresh()}
                disabled={refreshing || syncing}
                aria-label="Muat ulang dokumen monitoring"
                title="Muat ulang dokumen"
                className="shrink-0"
              >
                <RefreshCw
                  className={cn("size-4", (refreshing || syncing) && "animate-spin")}
                  aria-hidden="true"
                />
              </Button>
            </div>
          </div>

          {records.length === 0 ? (
            <EmptyState
              icon={<FolderOpen className="size-5" aria-hidden="true" />}
              title="Belum ada bahan ajar untuk dipantau"
              description="Tambahkan bahan ajar terlebih dahulu. Setelah itu dokumen ND ke KEU, SK semua tahun, checklist, persekot, dan daftar honor tiap judul akan tampil di sini."
            />
          ) : docsLoading ? (
            <div
              className="flex flex-col gap-3 p-5"
              aria-label="Memuat dokumen monitoring"
              role="status"
            >
              {[0, 1, 2].map((item) => (
                <div key={item} className="animate-shimmer h-12 rounded-xl" />
              ))}
              <span className="sr-only">Memuat dokumen monitoring...</span>
            </div>
          ) : (
            <>
              <div className="border-b border-line p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="relative min-w-0 flex-1">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
                      aria-hidden="true"
                    />
                    <Input
                      type="search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Cari judul, jenis, prodi, tim, atau dokumen..."
                      aria-label="Cari judul buku atau dokumen"
                      autoComplete="off"
                      className="pr-9 pl-9 [&::-webkit-search-cancel-button]:hidden"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery("")}
                        aria-label="Hapus pencarian"
                        className="absolute top-1/2 right-1.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                      >
                        <X className="size-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Select
                      aria-label="Urutkan daftar dokumen"
                      value={sort.key}
                      onChange={(event) => {
                        const key = event.target.value as MonitoringSortKey
                        setSort({ key, dir: defaultSortDirection(key) })
                      }}
                      wrapperClassName="min-w-0 flex-1 sm:w-[190px] sm:flex-none"
                    >
                      {MONITORING_SORT_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                    <Button
                      variant="secondary"
                      size="icon"
                      onClick={toggleSortDirection}
                      aria-label={
                        sort.dir === "asc"
                          ? "Urutan menaik — klik untuk menurunkan"
                          : "Urutan menurun — klik untuk menaikkan"
                      }
                      title={
                        sort.dir === "asc"
                          ? "Urutan menaik — klik untuk menurunkan"
                          : "Urutan menurun — klik untuk menaikkan"
                      }
                      className="shrink-0"
                    >
                      {sort.dir === "asc" ? (
                        <ArrowUpward className="size-4" aria-hidden="true" />
                      ) : (
                        <ArrowDownward className="size-4" aria-hidden="true" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>

              {sorted.length === 0 ? (
                <EmptyState
                  compact
                  icon={<Search className="size-5" aria-hidden="true" />}
                  title="Tidak ada judul yang cocok"
                  description="Tidak ada bahan ajar yang sesuai dengan pencarian yang diketik."
                  action={
                    <Button variant="secondary" onClick={() => setQuery("")}>
                      Reset pencarian
                    </Button>
                  }
                />
              ) : (
                <>
                  {/* Tabel untuk layar lebar */}
                  <div className="hidden overflow-x-auto xl:block">
                    <table className="w-full min-w-[948px] table-fixed border-collapse text-left">
                      <caption className="sr-only">Dokumen per judul buku</caption>
                      <colgroup>
                        <col />
                        <col className="w-[142px]" />
                        <col className="w-[120px]" />
                        <col className="w-[112px]" />
                        <col className="w-[116px]" />
                        <col className="w-[86px]" />
                        <col className="w-[146px]" />
                        <col className="w-[64px]" />
                      </colgroup>
                      <thead>
                        <tr className="border-b border-line bg-surface-2/70 text-xs text-muted">
                          <SortableHeader
                            label="Bahan Ajar"
                            sortKey="judul"
                            sort={sort}
                            onSort={applySort}
                            title="Urutkan berdasarkan judul"
                            className="pr-3 pl-5"
                          />
                          <SortableHeader
                            label="Status"
                            sortKey="status"
                            sort={sort}
                            onSort={applySort}
                            title="Urutkan berdasarkan status penulisan (Usulan Baru → Drop)"
                          />
                          <SortableHeader
                            label="ND ke KEU"
                            sortKey="nd"
                            sort={sort}
                            onSort={applySort}
                            title="Urutkan berdasarkan ND ke KEU (Belum → Tanpa Honor)"
                          />
                          <SortableHeader
                            label="SK Semua Tahun"
                            sortKey="sk"
                            sort={sort}
                            onSort={applySort}
                            title="Urutkan berdasarkan tahun SK terbaru"
                          />
                          <SortableHeader
                            label="Checklist"
                            sortKey="checklist"
                            sort={sort}
                            onSort={applySort}
                            title="Urutkan berdasarkan jumlah checklist"
                          />
                          <th scope="col" className="px-3 py-2.5 font-medium">
                            Persekot
                          </th>
                          <SortableHeader
                            label="Honor"
                            sortKey="honor"
                            sort={sort}
                            onSort={applySort}
                            title="Urutkan berdasarkan total honor dibayarkan"
                          />
                          <th scope="col" className="py-2.5 pr-5 pl-3 text-right font-medium">
                            Aksi
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line text-[13px]">
                        {pageItems.map((row) => {
                          const record = row.record
                          const title = record.JUDUL.trim() || "(Tanpa judul)"
                          const nd = row.ndStatus
                          const status = record.PROGRESS_PENULISAN.trim()
                          return (
                            <tr
                              key={record.ID}
                              className="align-top transition-colors hover:bg-surface-2/60"
                            >
                              <td className="py-3.5 pr-3 pl-5">
                                <button
                                  type="button"
                                  onClick={() => openDetail(row)}
                                  title="Lihat dokumen judul ini"
                                  className="group block w-full text-left"
                                >
                                  <span className="line-clamp-2 text-sm leading-snug font-semibold text-ink transition-colors group-hover:text-primary">
                                    {title}
                                  </span>
                                </button>
                                {record.PRODI && (
                                  <div className="mt-1.5 flex flex-wrap items-center gap-1">
                                    <Badge tone="neutral">{record.PRODI}</Badge>
                                  </div>
                                )}
                              </td>
                              <td className="px-3 py-3.5">
                                <Badge tone={status ? progressTone(status) : "neutral"}>
                                  {status || "Belum diisi"}
                                </Badge>
                              </td>
                              <td className="px-3 py-3.5">
                                <Badge tone={nd ? ndTone(nd) : "neutral"}>
                                  {nd || "Belum diisi"}
                                </Badge>
                              </td>
                              <td className="px-3 py-3.5">
                                <SkLinks items={row.skItems} />
                              </td>
                              <td className="px-3 py-3.5">
                                <ChecklistCell row={row} />
                              </td>
                              <td className="px-3 py-3.5">
                                <Badge tone="brass">Segera</Badge>
                              </td>
                              <td className="px-3 py-3.5">
                                <HonorCell row={row} />
                              </td>
                              <td className="py-3.5 pr-5 pl-3">
                                <div className="flex justify-end">
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    onClick={() => openDetail(row)}
                                    aria-label={`Lihat dokumen ${title}`}
                                    title="Lihat dokumen"
                                    className="text-muted hover:text-ink"
                                  >
                                    <Eye className="size-4" aria-hidden="true" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Kartu untuk layar kecil dan tablet */}
                  <MonitoringCards rows={pageItems} onOpenDetail={openDetail} />

                  <div className="border-t border-line px-4 pb-4 sm:px-5">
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
            </>
          )}
        </div>
      </div>

      {selectedId !== null &&
        (selectedRow ? (
          <MonitoringDetail
            summary={selectedRow}
            backLabel="Kembali ke monitoring dokumen"
            onBack={backToList}
          />
        ) : (
          <MissingMonitoring onBack={backToList} />
        ))}
    </div>
  )
}
