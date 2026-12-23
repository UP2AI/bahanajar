import * as React from "react"
import {
  CircleAlert,
  DeleteSweep,
  Event,
  Eye,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from "@/components/ui/icon"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input, Select } from "@/components/ui/form-controls"
import {
  EmptyState,
  InlineAlert,
  PageHeader,
  PANEL_CLASS,
  ProgressBar,
} from "@/components/ui/misc"
import { Pagination, type PageSizeOption } from "@/components/ui/pagination"
import { cn } from "@/lib/cn"
import { formatDateTime, formatPercent, relativeTime } from "@/lib/format"
import { ndTone, progressTone } from "@/lib/status"
import { PRODI_OPTIONS, type BahanAjar } from "@/lib/types"
import { useRecords } from "@/store/records-store"

type PeriodFilter = "all" | "7" | "30" | "90"
type ArchiveSort = "deleted-desc" | "deleted-asc" | "judul-asc"

const PERIOD_OPTIONS: { value: PeriodFilter; label: string; days: number }[] = [
  { value: "all", label: "Semua waktu", days: 0 },
  { value: "7", label: "7 hari terakhir", days: 7 },
  { value: "30", label: "30 hari terakhir", days: 30 },
  { value: "90", label: "90 hari terakhir", days: 90 },
]

const SORT_OPTIONS: { value: ArchiveSort; label: string }[] = [
  { value: "deleted-desc", label: "Terbaru dihapus" },
  { value: "deleted-asc", label: "Terlama dihapus" },
  { value: "judul-asc", label: "Judul A-Z" },
]

const PAGE_SIZE_OPTIONS: PageSizeOption[] = [10, 25, 50, "all"]

function timeOf(value: string): number {
  const time = new Date(value).getTime()
  return Number.isNaN(time) ? 0 : time
}

function compareText(a: string, b: string): number {
  return a.localeCompare(b, "id-ID", { numeric: true, sensitivity: "base" })
}

function prodiList(value: string): string[] {
  return Array.from(new Set(value.split(",").map((part) => part.trim()).filter(Boolean)))
}

function buildJenisOptions(records: BahanAjar[]): string[] {
  return Array.from(
    new Set(records.map((record) => record.JENIS_BAHAN_AJAR.trim()).filter(Boolean)),
  ).sort((a, b) => compareText(a, b))
}

function buildProdiOptions(records: BahanAjar[]): string[] {
  const extras = new Set<string>()
  for (const record of records) {
    for (const part of prodiList(record.PRODI)) {
      if (!(PRODI_OPTIONS as readonly string[]).includes(part)) extras.add(part)
    }
  }
  return [...PRODI_OPTIONS, ...[...extras].sort((a, b) => compareText(a, b))]
}

function sortArchive(list: BahanAjar[], sort: ArchiveSort): BahanAjar[] {
  const sorted = [...list]
  sorted.sort((a, b) => {
    let diff = 0
    if (sort === "judul-asc") {
      diff = compareText(a.JUDUL, b.JUDUL)
    } else {
      const ta = timeOf(a.DELETED_AT)
      const tb = timeOf(b.DELETED_AT)
      // Data lama tanpa DELETED_AT selalu diletakkan di bawah.
      if (ta === 0 && tb !== 0) return 1
      if (tb === 0 && ta !== 0) return -1
      if (ta !== 0 && tb !== 0) {
        diff = sort === "deleted-asc" ? ta - tb : tb - ta
      }
      if (diff === 0) diff = timeOf(b.UPDATED_AT) - timeOf(a.UPDATED_AT)
    }
    if (diff !== 0) return diff
    const byTitle = compareText(a.JUDUL, b.JUDUL)
    if (byTitle !== 0) return byTitle
    return compareText(a.ID, b.ID)
  })
  return sorted
}

interface ArchiveViewProps {
  onOpenDetail: (record: BahanAjar) => void
  onRestore: (record: BahanAjar) => void
}

export function ArchiveView({ onOpenDetail, onRestore }: ArchiveViewProps) {
  const { archive, archiveError, archiveLoading, refreshArchive } = useRecords()
  const [query, setQuery] = React.useState("")
  const [jenis, setJenis] = React.useState("")
  const [prodi, setProdi] = React.useState("")
  const [period, setPeriod] = React.useState<PeriodFilter>("all")
  const [sort, setSort] = React.useState<ArchiveSort>("deleted-desc")
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState<PageSizeOption>(10)
  const [retrying, setRetrying] = React.useState(false)

  const jenisOptions = React.useMemo(() => buildJenisOptions(archive), [archive])
  const prodiOptions = React.useMemo(() => buildProdiOptions(archive), [archive])

  const filtered = React.useMemo(() => {
    const tokens = query.toLocaleLowerCase("id-ID").trim().split(/\s+/).filter(Boolean)
    const periodDays = PERIOD_OPTIONS.find((option) => option.value === period)?.days ?? 0
    const cutoff = periodDays > 0 ? Date.now() - periodDays * 86_400_000 : null
    const list = archive.filter((record) => {
      if (jenis && record.JENIS_BAHAN_AJAR.trim() !== jenis) return false
      if (prodi && !prodiList(record.PRODI).includes(prodi)) return false
      if (cutoff !== null) {
        const deletedAt = timeOf(record.DELETED_AT)
        if (deletedAt === 0 || deletedAt < cutoff) return false
      }
      if (tokens.length > 0) {
        const haystack = [
          record.JUDUL,
          record.JENIS_BAHAN_AJAR,
          record.PRODI,
          record.PROGRESS_PENULISAN,
          record.ND_KE_KEU,
          record.TIM_PENYUSUN,
          record.CATATAN,
          record.ID,
        ]
          .join(" \n ")
          .toLocaleLowerCase("id-ID")
        if (!tokens.every((token) => haystack.includes(token))) return false
      }
      return true
    })
    return sortArchive(list, sort)
  }, [archive, query, jenis, prodi, period, sort])

  React.useEffect(() => {
    setPage(1)
  }, [query, jenis, prodi, period, sort, pageSize])

  const totalItems = filtered.length
  const itemsPerPage = pageSize === "all" ? Math.max(1, totalItems) : pageSize
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage))
  const currentPage = Math.min(page, totalPages)
  const startIndex = (currentPage - 1) * itemsPerPage
  const pageItems = filtered.slice(startIndex, startIndex + itemsPerPage)
  const rangeStart = totalItems === 0 ? 0 : startIndex + 1
  const rangeEnd = Math.min(totalItems, startIndex + itemsPerPage)

  const hasActiveFilters = Boolean(query || jenis || prodi || period !== "all")
  const missingDeletedAt = React.useMemo(
    () => archive.filter((record) => timeOf(record.DELETED_AT) === 0).length,
    [archive],
  )

  function resetFilters() {
    setQuery("")
    setJenis("")
    setProdi("")
    setPeriod("all")
    setSort("deleted-desc")
  }

  async function handleRetry() {
    setRetrying(true)
    await refreshArchive()
    setRetrying(false)
  }

  return (
    <div>
      <PageHeader
        title="Data Hapus"
        description="Bahan ajar yang dihapus dari database utama tetap tersimpan di sheet obselete. Periksa tanggal penghapusannya lalu pulihkan bila diperlukan."
      />

      {archiveError && (
        <InlineAlert
          tone="danger"
          className="mb-5"
          action={
            <Button variant="secondary" size="sm" onClick={() => void handleRetry()} loading={retrying}>
              Coba lagi
            </Button>
          }
        >
          <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">
            Gagal memuat data terhapus: {archiveError}
            {archive.length > 0 ? " Data di bawah ini mungkin belum terbaru." : ""}
          </span>
        </InlineAlert>
      )}

      <div className={cn(PANEL_CLASS, "overflow-hidden")}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2">
            <DeleteSweep className="size-4.5 text-muted" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-ink">Daftar Data Terhapus</h2>
          </div>
          <span className="tabular rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-muted">
            {hasActiveFilters
              ? `${filtered.length} dari ${archive.length} data`
              : `${archive.length} data terhapus`}
          </span>
        </div>

        {archive.length > 0 && (
          <div className="flex flex-col gap-3 border-b border-line p-4 sm:p-5">
            <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Cari judul, prodi, penyusun, atau catatan..."
                  aria-label="Cari di data terhapus"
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
                  aria-label="Filter tanggal hapus"
                  value={period}
                  onChange={(event) => setPeriod(event.target.value as PeriodFilter)}
                  wrapperClassName="min-w-0 flex-1 sm:w-[170px] sm:flex-none"
                >
                  {PERIOD_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
                <Select
                  aria-label="Urutkan data terhapus"
                  value={sort}
                  onChange={(event) => setSort(event.target.value as ArchiveSort)}
                  wrapperClassName="min-w-0 flex-1 sm:w-[170px] sm:flex-none"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={() => void handleRetry()}
                  disabled={retrying}
                  aria-label="Muat ulang data terhapus"
                  title="Muat ulang data terhapus"
                  className="shrink-0"
                >
                  <RefreshCw className={cn("size-4", retrying && "animate-spin")} aria-hidden="true" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:max-w-md">
              <Select
                aria-label="Filter jenis bahan ajar di data terhapus"
                value={jenis}
                onChange={(event) => setJenis(event.target.value)}
              >
                <option value="">Semua jenis</option>
                {jenisOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
              <Select
                aria-label="Filter prodi di data terhapus"
                value={prodi}
                onChange={(event) => setProdi(event.target.value)}
              >
                <option value="">Semua prodi</option>
                {prodiOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </div>

            {hasActiveFilters && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <span className="tabular">
                  <span className="font-semibold text-ink-soft">{filtered.length}</span> dari{" "}
                  <span className="font-semibold text-ink-soft">{archive.length}</span> data cocok
                  dengan filter.
                </span>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded font-semibold text-primary transition-colors hover:text-primary-hover"
                >
                  <X className="size-3.5" aria-hidden="true" />
                  Reset filter
                </button>
              </div>
            )}

            {missingDeletedAt > 0 && (
              <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted">
                <Event className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {missingDeletedAt} data lama belum memiliki tanggal hapus karena dihapus sebelum
                  pembaruan backend. Data tetap bisa dipulihkan dan tidak ikut terfilter berdasarkan
                  tanggal.
                </span>
              </p>
            )}
          </div>
        )}

        {archiveLoading && archive.length === 0 ? (
          <div className="flex flex-col gap-3 p-5" aria-label="Memuat data terhapus" role="status">
            {[0, 1, 2].map((item) => (
              <div key={item} className="animate-shimmer h-12 rounded-xl" />
            ))}
            <span className="sr-only">Memuat data terhapus...</span>
          </div>
        ) : archive.length === 0 ? (
          <EmptyState
            icon={<DeleteSweep className="size-5" aria-hidden="true" />}
            title="Belum ada data terhapus"
            description="Data yang dihapus dari database utama akan muncul di sini beserta tanggal penghapusannya dan bisa dipulihkan kembali."
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            compact
            icon={<Search className="size-5" aria-hidden="true" />}
            title="Tidak ada yang cocok"
            description="Tidak ada data terhapus yang sesuai dengan pencarian atau filter yang dipilih."
            action={
              <Button variant="secondary" onClick={resetFilters}>
                Reset filter
              </Button>
            }
          />
        ) : (
          <>
            {/* Tabel untuk layar lebar */}
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-[920px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line bg-surface-2/70 text-xs text-muted">
                    <th scope="col" className="w-12 py-3 pr-2 pl-5 font-medium">
                      #
                    </th>
                    <th scope="col" className="min-w-[280px] px-3 py-3 font-medium">
                      Bahan Ajar
                    </th>
                    <th scope="col" className="min-w-[190px] px-3 py-3 font-medium">
                      Status
                    </th>
                    <th scope="col" className="min-w-[170px] px-3 py-3 font-medium">
                      Dihapus
                    </th>
                    <th scope="col" className="py-3 pr-5 pl-3 text-right font-medium">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-[13px]">
                  {pageItems.map((record, index) => {
                    const title = record.JUDUL || "(Tanpa judul)"
                    const rowNumber = startIndex + index + 1
                    const prodiItems = prodiList(record.PRODI)
                    const deletedAt = timeOf(record.DELETED_AT)
                    return (
                      <tr
                        key={record.ID}
                        className="align-middle transition-colors hover:bg-surface-2/60"
                      >
                        <td className="tabular py-3.5 pr-2 pl-5 text-xs font-medium text-muted">
                          {rowNumber}
                        </td>
                        <td className="max-w-[340px] px-3 py-3.5">
                          <button
                            type="button"
                            onClick={() => onOpenDetail(record)}
                            className="group block w-full text-left"
                            title="Lihat detail"
                          >
                            <span className="line-clamp-2 text-sm leading-snug font-semibold text-ink transition-colors group-hover:text-primary">
                              {title}
                            </span>
                          </button>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1">
                            <Badge tone="primary">
                              {record.JENIS_BAHAN_AJAR || "Tanpa jenis"}
                            </Badge>
                            {prodiItems.map((part) => (
                              <Badge key={part} tone="neutral">
                                {part}
                              </Badge>
                            ))}
                          </div>
                          {record.TIM_PENYUSUN.trim() && (
                            <p
                              className="mt-1.5 truncate text-xs text-muted"
                              title={record.TIM_PENYUSUN}
                            >
                              Penyusun:{" "}
                              <span className="font-medium text-ink-soft">
                                {record.TIM_PENYUSUN.split(/\r?\n/)[0]?.trim()}
                              </span>
                            </p>
                          )}
                        </td>
                        <td className="min-w-[190px] px-3 py-3.5">
                          <div className="flex items-center gap-2">
                            <ProgressBar
                              value={record.PERSENTASE_PENYELESAIAN}
                              className="flex-1"
                              label={`Penyelesaian ${title}`}
                            />
                            <span className="tabular w-9 text-right text-xs font-semibold text-ink">
                              {formatPercent(record.PERSENTASE_PENYELESAIAN)}
                            </span>
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-1">
                            <Badge tone={progressTone(record.PROGRESS_PENULISAN)}>
                              {record.PROGRESS_PENULISAN || "Belum diisi"}
                            </Badge>
                            <Badge tone={ndTone(record.ND_KE_KEU)}>
                              ND: {record.ND_KE_KEU || "-"}
                            </Badge>
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          {deletedAt > 0 ? (
                            <>
                              <span className="block text-[13px] font-medium whitespace-nowrap text-ink">
                                {formatDateTime(record.DELETED_AT)}
                              </span>
                              <span
                                className="mt-0.5 block text-xs text-muted"
                                title={record.DELETED_AT}
                              >
                                {relativeTime(record.DELETED_AT)}
                              </span>
                            </>
                          ) : (
                            <span
                              className="text-xs text-muted"
                              title="Data dihapus sebelum kolom DELETED_AT ditambahkan ke sheet obselete."
                            >
                              Tidak tercatat
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 pr-5 pl-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => onOpenDetail(record)}
                              aria-label={`Lihat detail ${title}`}
                              title="Lihat detail"
                              className="text-muted hover:text-ink"
                            >
                              <Eye className="size-4" aria-hidden="true" />
                            </Button>
                            <Button variant="secondary" size="sm" onClick={() => onRestore(record)}>
                              <RotateCcw className="size-3.5" aria-hidden="true" />
                              Pulihkan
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
            <ul className="flex flex-col gap-3 p-4 sm:p-5 xl:hidden">
              {pageItems.map((record, index) => {
                const title = record.JUDUL || "(Tanpa judul)"
                const rowNumber = startIndex + index + 1
                const prodiItems = prodiList(record.PRODI)
                const deletedAt = timeOf(record.DELETED_AT)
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
                          className="block w-full text-left"
                        >
                          <span className="line-clamp-2 text-sm leading-snug font-semibold text-ink hover:text-primary">
                            {title}
                          </span>
                        </button>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1">
                          <Badge tone="primary">
                            {record.JENIS_BAHAN_AJAR || "Tanpa jenis"}
                          </Badge>
                          {prodiItems.map((part) => (
                            <Badge key={part} tone="neutral">
                              {part}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3.5 flex items-center gap-2.5">
                      <ProgressBar
                        value={record.PERSENTASE_PENYELESAIAN}
                        className="flex-1"
                        label={`Penyelesaian ${title}`}
                      />
                      <span className="tabular w-9 text-right text-xs font-semibold text-ink">
                        {formatPercent(record.PERSENTASE_PENYELESAIAN)}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1">
                      <Badge tone={progressTone(record.PROGRESS_PENULISAN)}>
                        {record.PROGRESS_PENULISAN || "Belum diisi"}
                      </Badge>
                      <Badge tone={ndTone(record.ND_KE_KEU)}>
                        ND: {record.ND_KE_KEU || "-"}
                      </Badge>
                    </div>

                    <p className="mt-3.5 flex items-center gap-1.5 border-t border-line pt-3.5 text-xs text-muted">
                      <Event className="size-3.5 shrink-0" aria-hidden="true" />
                      {deletedAt > 0 ? (
                        <span>
                          Dihapus{" "}
                          <span className="font-medium text-ink-soft">
                            {formatDateTime(record.DELETED_AT)}
                          </span>{" "}
                          ({relativeTime(record.DELETED_AT)})
                        </span>
                      ) : (
                        <span>Tanggal hapus tidak tercatat</span>
                      )}
                    </p>

                    <div className="mt-3.5 flex items-center justify-end gap-1.5">
                      <Button variant="ghost" size="sm" onClick={() => onOpenDetail(record)}>
                        <Eye className="size-3.5" aria-hidden="true" />
                        Detail
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => onRestore(record)}>
                        <RotateCcw className="size-3.5" aria-hidden="true" />
                        Pulihkan
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>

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
      </div>
    </div>
  )
}
