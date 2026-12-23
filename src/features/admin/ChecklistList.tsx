import * as React from "react"
import {
  CircleAlert,
  CircleCheck,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  TaskAlt,
  Trash2,
  TriangleAlert,
  X,
} from "@/components/ui/icon"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/form-controls"
import { EmptyState, InlineAlert, PANEL_CLASS, ProgressBar } from "@/components/ui/misc"
import { Pagination, type PageSizeOption } from "@/components/ui/pagination"
import { cn } from "@/lib/cn"
import { checklistProgress } from "@/lib/checklist"
import { formatDateTime, relativeTime } from "@/lib/format"
import { formatPeople } from "@/lib/names"
import { useToast } from "@/lib/toast"
import type { BahanAjar, Checklist } from "@/lib/types"
import { useChecklists } from "@/store/checklist-store"
import { useRecords } from "@/store/records-store"

const PAGE_SIZE_OPTIONS: PageSizeOption[] = [10, 25, 50, "all"]

function timeOf(value: string): number {
  const time = new Date(value).getTime()
  return Number.isNaN(time) ? 0 : time
}

/** Rapikan teks multi-baris menjadi satu baris untuk sel tabel. */
function singleLine(value: string): string {
  return value.replace(/\s+/g, " ").trim()
}

interface ChecklistListProps {
  onCreate: () => void
  onOpenDetail: (checklist: Checklist) => void
  onEdit: (checklist: Checklist) => void
  onDelete: (checklist: Checklist) => void
}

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
      <p className="mt-2 text-xs text-muted">{sub}</p>
    </div>
  )
}

function PersonCell({ names }: { names: readonly string[] }) {
  const text = formatPeople(names)
  if (!text) return <span className="text-xs text-muted">-</span>
  return (
    <span className="line-clamp-2 text-xs leading-relaxed text-ink-soft" title={text}>
      {text}
    </span>
  )
}

function ChecklistCards({
  items,
  startIndex,
  recordById,
  onOpenDetail,
  onEdit,
  onDelete,
}: {
  items: Checklist[]
  startIndex: number
  recordById: ReadonlyMap<string, BahanAjar>
  onOpenDetail: (checklist: Checklist) => void
  onEdit: (checklist: Checklist) => void
  onDelete: (checklist: Checklist) => void
}) {
  return (
    <ul className="flex flex-col gap-3 p-4 sm:p-5 xl:hidden">
      {items.map((item, index) => {
        const title = item.JUDUL.trim() || "(Tanpa judul)"
        const rowNumber = startIndex + index + 1
        const record = recordById.get(item.ID_BAHAN_AJAR)
        const progress = checklistProgress(item.ITEMS)
        return (
          <li key={item.ID} className="rounded-xl border border-line bg-surface p-4">
            <div className="flex items-start gap-3">
              <span className="tabular mt-0.5 w-5 shrink-0 text-xs font-medium text-muted">
                {rowNumber}
              </span>
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => onOpenDetail(item)}
                  className="block w-full text-left"
                >
                  <span className="line-clamp-2 text-sm leading-snug font-semibold text-ink hover:text-primary">
                    {title}
                  </span>
                </button>
                <div className="mt-1.5 flex flex-wrap items-center gap-1">
                  {record?.JENIS_BAHAN_AJAR && (
                    <Badge tone="primary">{record.JENIS_BAHAN_AJAR}</Badge>
                  )}
                  {record?.PRODI && <Badge tone="neutral">{record.PRODI}</Badge>}
                  {!record && item.ID_BAHAN_AJAR && (
                    <Badge tone="warn">Data bahan ajar tidak ditemukan</Badge>
                  )}
                </div>
              </div>
              <Badge tone={progress.unchecked === 0 ? "ok" : "info"} className="mt-0.5 shrink-0">
                {progress.checked}/{progress.total}
              </Badge>
            </div>

            <ProgressBar
              value={progress.percent}
              className="mt-3.5"
              tone={progress.unchecked === 0 ? "ok" : "auto"}
              label={`Progres checklist ${title}`}
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              <span className="font-medium text-ok">Ada {progress.ada}</span> ·{" "}
              <span className="font-medium text-danger">Tidak {progress.tidak}</span> · Belum{" "}
              {progress.unchecked}
            </p>

            <dl className="mt-3.5 grid grid-cols-2 gap-x-3 gap-y-3 border-t border-line pt-3.5 text-xs">
              <div className="min-w-0">
                <dt className="text-muted">Penulis</dt>
                <dd className="mt-0.5 leading-relaxed break-words text-ink-soft">
                  {formatPeople(item.NAMA_PENULIS) || "-"}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-muted">Reviewer Keilmuan</dt>
                <dd className="mt-0.5 leading-relaxed break-words text-ink-soft">
                  {formatPeople(item.REVIEWER_KEILMUAN) || "-"}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-muted">Editor</dt>
                <dd className="mt-0.5 leading-relaxed break-words text-ink-soft">
                  {formatPeople(item.EDITOR) || "-"}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-muted">Editor Tata Letak</dt>
                <dd className="mt-0.5 leading-relaxed break-words text-ink-soft">
                  {formatPeople(item.EDITOR_TATA_LETAK) || "-"}
                </dd>
              </div>
              {item.MATA_KULIAH.trim() && (
                <div className="col-span-2 min-w-0">
                  <dt className="text-muted">Nama Mata Kuliah Terkait</dt>
                  <dd className="mt-0.5 leading-relaxed break-words text-ink-soft">
                    {singleLine(item.MATA_KULIAH)}
                  </dd>
                </div>
              )}
            </dl>

            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <span className="text-[11px] text-muted" title={formatDateTime(item.UPDATED_AT)}>
                Diperbarui {relativeTime(item.UPDATED_AT)}
              </span>
              <div className="flex flex-wrap items-center justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => onOpenDetail(item)}>
                  <Eye className="size-3.5" aria-hidden="true" />
                  Detail
                </Button>
                <Button variant="ghost" size="sm" onClick={() => onEdit(item)}>
                  <Pencil className="size-3.5" aria-hidden="true" />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onDelete(item)}
                  className="text-danger hover:bg-danger-soft hover:text-danger"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  Hapus
                </Button>
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * Tab "Daftar checklist" di halaman Administrasi: ringkasan, pencarian,
 * tabel desktop, kartu mobile, paginasi, dan aksi lihat/edit/hapus.
 */
export function ChecklistList({ onCreate, onOpenDetail, onEdit, onDelete }: ChecklistListProps) {
  const { checklists, loading, error, refreshChecklists } = useChecklists()
  const { records } = useRecords()
  const toast = useToast()

  const [query, setQuery] = React.useState("")
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState<PageSizeOption>(10)
  const [refreshing, setRefreshing] = React.useState(false)

  const recordById = React.useMemo(
    () => new Map(records.map((record) => [record.ID, record])),
    [records],
  )

  const stats = React.useMemo(() => {
    let complete = 0
    let flagged = 0
    for (const item of checklists) {
      const progress = checklistProgress(item.ITEMS)
      if (progress.unchecked === 0) complete += 1
      if (progress.tidak > 0) flagged += 1
    }
    return { total: checklists.length, complete, flagged }
  }, [checklists])

  const filtered = React.useMemo(() => {
    const tokens = query.toLocaleLowerCase("id-ID").trim().split(/\s+/).filter(Boolean)
    const list = checklists.filter((item) => {
      if (tokens.length === 0) return true
      const record = recordById.get(item.ID_BAHAN_AJAR)
      const haystack = [
        item.JUDUL,
        item.MATA_KULIAH,
        formatPeople(item.NAMA_PENULIS),
        formatPeople(item.REVIEWER_KEILMUAN),
        formatPeople(item.EDITOR),
        formatPeople(item.EDITOR_TATA_LETAK),
        record?.JENIS_BAHAN_AJAR ?? "",
        record?.PRODI ?? "",
      ]
        .join(" \n ")
        .toLocaleLowerCase("id-ID")
      return tokens.every((token) => haystack.includes(token))
    })
    return [...list].sort((a, b) => {
      const byTime = timeOf(b.UPDATED_AT) - timeOf(a.UPDATED_AT)
      if (byTime !== 0) return byTime
      const byTitle = a.JUDUL.localeCompare(b.JUDUL, "id-ID", {
        numeric: true,
        sensitivity: "base",
      })
      if (byTitle !== 0) return byTitle
      return a.ID.localeCompare(b.ID)
    })
  }, [checklists, query, recordById])

  React.useEffect(() => {
    setPage(1)
  }, [query, pageSize])

  const totalItems = filtered.length
  const itemsPerPage = pageSize === "all" ? Math.max(1, totalItems) : pageSize
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage))
  const currentPage = Math.min(page, totalPages)
  const startIndex = (currentPage - 1) * itemsPerPage
  const pageItems = filtered.slice(startIndex, startIndex + itemsPerPage)
  const rangeStart = totalItems === 0 ? 0 : startIndex + 1
  const rangeEnd = Math.min(totalItems, startIndex + itemsPerPage)
  const hasQuery = query.trim().length > 0
  const needsBackendUpdate = Boolean(error && /tidak dikenali oleh server/i.test(error))
  const emptyButError = Boolean(error && checklists.length === 0)

  async function handleRefresh() {
    if (refreshing) return
    setRefreshing(true)
    const ok = await refreshChecklists()
    setRefreshing(false)
    if (ok) {
      toast.success("Checklist dimuat ulang", "Daftar checklist terbaru sudah dimuat dari Google Sheets.")
    } else {
      toast.error("Gagal memuat checklist", "Periksa koneksi internet lalu coba lagi.")
    }
  }

  return (
    <div>
      {error && (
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
            Gagal memuat daftar checklist: {error}
            {needsBackendUpdate
              ? " Terapkan ulang appscript-with-deleted-at.txt lalu Deploy > New version agar server mendukung menu checklist."
              : ""}
          </span>
        </InlineAlert>
      )}

      {checklists.length > 0 && (
        <section
          aria-label="Ringkasan checklist"
          className="animate-rise mb-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3"
        >
          <SummaryCard
            label="Total checklist"
            value={stats.total}
            sub={`${stats.total} checklist tersimpan`}
            icon={<TaskAlt className="size-4.5" aria-hidden="true" />}
            toneClass="bg-primary-soft text-primary"
          />
          <SummaryCard
            label="Selesai diperiksa"
            value={stats.complete}
            sub={`dari ${stats.total} checklist`}
            icon={<CircleCheck className="size-4.5" aria-hidden="true" />}
            toneClass="bg-ok-soft text-ok"
          />
          <SummaryCard
            label="Ada temuan Tidak Ada"
            value={stats.flagged}
            sub="checklist dengan butir Tidak Ada"
            icon={<TriangleAlert className="size-4.5" aria-hidden="true" />}
            toneClass="bg-warn-soft text-warn"
          />
        </section>
      )}

      <div className={cn(PANEL_CLASS, "overflow-hidden")}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2">
            <TaskAlt className="size-4.5 text-muted" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-ink">Daftar Checklist</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="tabular rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-muted">
              {hasQuery
                ? `${filtered.length} dari ${checklists.length} data`
                : `${checklists.length} total data`}
            </span>
            <Button
              variant="secondary"
              size="icon"
              onClick={() => void handleRefresh()}
              disabled={refreshing}
              aria-label="Muat ulang daftar checklist"
              title="Muat ulang daftar checklist"
              className="shrink-0"
            >
              <RefreshCw
                className={cn("size-4", refreshing && "animate-spin")}
                aria-hidden="true"
              />
            </Button>
            <Button size="sm" onClick={onCreate} className="h-9 px-3">
              <Plus className="size-4" aria-hidden="true" />
              Buat checklist
            </Button>
          </div>
        </div>

        {loading && checklists.length === 0 ? (
          <div className="flex flex-col gap-3 p-5" aria-label="Memuat daftar checklist" role="status">
            {[0, 1, 2].map((item) => (
              <div key={item} className="animate-shimmer h-12 rounded-xl" />
            ))}
            <span className="sr-only">Memuat daftar checklist...</span>
          </div>
        ) : checklists.length === 0 ? (
          emptyButError ? (
            <EmptyState
              icon={<CircleAlert className="size-5" aria-hidden="true" />}
              title="Daftar checklist belum dapat dimuat"
              description="Periksa koneksi internet dan pastikan backend Apps Script sudah diperbarui sesuai petunjuk di atas, lalu klik Coba lagi."
            />
          ) : (
            <EmptyState
              icon={<TaskAlt className="size-5" aria-hidden="true" />}
              title="Belum ada checklist"
              description="Buat checklist kelengkapan untuk bahan ajar di database. Judul dan nama penulis akan terisi otomatis, sisanya kamu lengkapi sendiri."
              action={
                <Button onClick={onCreate}>
                  <Plus className="size-4" aria-hidden="true" />
                  Buat checklist
                </Button>
              }
            />
          )
        ) : (
          <>
            <div className="border-b border-line p-4 sm:p-5">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Cari judul, penulis, reviewer, editor, atau mata kuliah..."
                  aria-label="Cari checklist"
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
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                compact
                icon={<Search className="size-5" aria-hidden="true" />}
                title="Tidak ada checklist yang cocok"
                description="Tidak ada checklist yang sesuai dengan pencarian yang diketik."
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
                  <table className="w-full min-w-[1080px] table-fixed border-collapse text-left">
                    <colgroup>
                      <col className="w-11" />
                      <col />
                      <col className="w-[124px]" />
                      <col className="w-[118px]" />
                      <col className="w-[108px]" />
                      <col className="w-[118px]" />
                      <col className="w-[132px]" />
                      <col className="w-[100px]" />
                      <col className="w-[104px]" />
                    </colgroup>
                    <thead>
                      <tr className="border-b border-line bg-surface-2/70 text-xs text-muted">
                        <th scope="col" className="py-3 pr-2 pl-5 font-medium">
                          #
                        </th>
                        <th scope="col" className="px-3 py-3 font-medium">
                          Bahan Ajar
                        </th>
                        <th scope="col" className="px-3 py-3 font-medium">
                          Penulis
                        </th>
                        <th scope="col" className="px-3 py-3 font-medium">
                          Reviewer Keilmuan
                        </th>
                        <th scope="col" className="px-3 py-3 font-medium">
                          Editor
                        </th>
                        <th scope="col" className="px-3 py-3 font-medium">
                          Editor Tata Letak
                        </th>
                        <th scope="col" className="px-3 py-3 font-medium">
                          Progres
                        </th>
                        <th scope="col" className="px-3 py-3 font-medium">
                          Diperbarui
                        </th>
                        <th scope="col" className="py-3 pr-5 pl-3 text-right font-medium">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line text-[13px]">
                      {pageItems.map((item, index) => {
                        const title = item.JUDUL.trim() || "(Tanpa judul)"
                        const rowNumber = startIndex + index + 1
                        const record = recordById.get(item.ID_BAHAN_AJAR)
                        const progress = checklistProgress(item.ITEMS)
                        return (
                          <tr
                            key={item.ID}
                            className="align-middle transition-colors hover:bg-surface-2/60"
                          >
                            <td className="tabular py-3.5 pr-2 pl-5 text-xs font-medium text-muted">
                              {rowNumber}
                            </td>
                            <td className="px-3 py-3.5">
                              <button
                                type="button"
                                onClick={() => onOpenDetail(item)}
                                className="group block w-full text-left"
                                title="Lihat detail checklist"
                              >
                                <span className="line-clamp-2 text-sm leading-snug font-semibold text-ink transition-colors group-hover:text-primary">
                                  {title}
                                </span>
                              </button>
                              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                                {record?.JENIS_BAHAN_AJAR && (
                                  <Badge tone="primary">{record.JENIS_BAHAN_AJAR}</Badge>
                                )}
                                {record?.PRODI && <Badge tone="neutral">{record.PRODI}</Badge>}
                                {!record && item.ID_BAHAN_AJAR && (
                                  <Badge tone="warn">Data bahan ajar tidak ditemukan</Badge>
                                )}
                              </div>
                              {item.MATA_KULIAH.trim() && (
                                <p
                                  className="mt-1.5 truncate text-xs text-muted"
                                  title={item.MATA_KULIAH}
                                >
                                  MK:{" "}
                                  <span className="font-medium text-ink-soft">
                                    {singleLine(item.MATA_KULIAH)}
                                  </span>
                                </p>
                              )}
                            </td>
                            <td className="px-3 py-3.5">
                              <PersonCell names={item.NAMA_PENULIS} />
                            </td>
                            <td className="px-3 py-3.5">
                              <PersonCell names={item.REVIEWER_KEILMUAN} />
                            </td>
                            <td className="px-3 py-3.5">
                              <PersonCell names={item.EDITOR} />
                            </td>
                            <td className="px-3 py-3.5">
                              <PersonCell names={item.EDITOR_TATA_LETAK} />
                            </td>
                            <td className="px-3 py-3.5">
                              <div className="flex items-center gap-2">
                                <ProgressBar
                                  value={progress.percent}
                                  className="min-w-0 flex-1"
                                  tone={progress.unchecked === 0 ? "ok" : "auto"}
                                  label={`Progres checklist ${title}`}
                                />
                                <span className="tabular w-10 shrink-0 text-right text-xs font-semibold text-ink">
                                  {progress.checked}/{progress.total}
                                </span>
                              </div>
                              <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                                <span className="font-medium text-ok">Ada {progress.ada}</span> ·{" "}
                                <span className="font-medium text-danger">
                                  Tidak {progress.tidak}
                                </span>{" "}
                                · Belum {progress.unchecked}
                              </p>
                            </td>
                            <td className="px-3 py-3.5">
                              <span
                                className="block text-xs leading-relaxed text-ink-soft"
                                title={formatDateTime(item.UPDATED_AT)}
                              >
                                {relativeTime(item.UPDATED_AT)}
                              </span>
                            </td>
                            <td className="py-3.5 pr-5 pl-3">
                              <div className="flex items-center justify-end gap-0.5">
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={() => onOpenDetail(item)}
                                  aria-label={`Lihat detail checklist ${title}`}
                                  title="Lihat detail"
                                  className="text-muted hover:text-ink"
                                >
                                  <Eye className="size-4" aria-hidden="true" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={() => onEdit(item)}
                                  aria-label={`Edit checklist ${title}`}
                                  title="Edit"
                                  className="text-muted hover:text-ink"
                                >
                                  <Pencil className="size-4" aria-hidden="true" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={() => onDelete(item)}
                                  aria-label={`Hapus checklist ${title}`}
                                  title="Hapus"
                                  className="text-muted hover:bg-danger-soft hover:text-danger"
                                >
                                  <Trash2 className="size-4" aria-hidden="true" />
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
                <ChecklistCards
                  items={pageItems}
                  startIndex={startIndex}
                  recordById={recordById}
                  onOpenDetail={onOpenDetail}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />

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
  )
}
