import * as React from "react"
import {
  CircleAlert,
  CircleCheck,
  Event,
  Eye,
  Pencil,
  Plus,
  Print,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "@/components/ui/icon"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/form-controls"
import { EmptyState, InlineAlert, PANEL_CLASS } from "@/components/ui/misc"
import { Pagination, type PageSizeOption } from "@/components/ui/pagination"
import { cn } from "@/lib/cn"
import { formatDateTime, formatRupiah, formatRupiahCompact, relativeTime } from "@/lib/format"
import { formatTanggalIndonesia, hitungHonorTotals } from "@/lib/honor"
import type { BahanAjar, Honor } from "@/lib/types"
import { useHonors } from "@/store/honor-store"
import { useRecords } from "@/store/records-store"

const PAGE_SIZE_OPTIONS: PageSizeOption[] = [10, 25, 50, "all"]

function timeOf(value: string): number {
  const time = new Date(value).getTime()
  return Number.isNaN(time) ? 0 : time
}

function singleLine(value: string): string {
  return value.replace(/\s+/g, " ").trim()
}

function compareText(a: string, b: string): number {
  return a.localeCompare(b, "id-ID", { numeric: true, sensitivity: "base" })
}

interface HonorListProps {
  onCreate: () => void
  onOpenDetail: (honor: Honor) => void
  onEdit: (honor: Honor) => void
  onDelete: (honor: Honor) => void
  onPrint: (honor: Honor) => void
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
      <p className="tabular font-display mt-3 text-[1.55rem] leading-none font-semibold break-words text-ink">
        {value}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-muted">{sub}</p>
    </div>
  )
}

function HonorCards({
  items,
  startIndex,
  recordById,
  onOpenDetail,
  onEdit,
  onDelete,
  onPrint,
}: {
  items: Honor[]
  startIndex: number
  recordById: ReadonlyMap<string, BahanAjar>
  onOpenDetail: (honor: Honor) => void
  onEdit: (honor: Honor) => void
  onDelete: (honor: Honor) => void
  onPrint: (honor: Honor) => void
}) {
  return (
    <ul className="flex flex-col gap-3 p-4 sm:p-5 xl:hidden">
      {items.map((item, index) => {
        const title = item.JUDUL.trim() || "(Tanpa judul)"
        const rowNumber = startIndex + index + 1
        const record = recordById.get(item.ID_BAHAN_AJAR)
        const totals = hitungHonorTotals(item.ROWS)
        const uraian = singleLine(item.URAIAN)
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
                  <Badge tone="info" className="gap-1">
                    <Event className="size-3" aria-hidden="true" />
                    {formatTanggalIndonesia(item.TANGGAL)}
                  </Badge>
                </div>
              </div>
              <Badge tone="brass" className="mt-0.5 shrink-0">
                {totals.penerima} penerima
              </Badge>
            </div>

            {uraian && (
              <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-muted">{uraian}</p>
            )}

            <dl className="mt-3.5 grid grid-cols-3 gap-x-3 border-t border-line pt-3 text-xs">
              <div className="min-w-0">
                <dt className="text-[11px] text-muted">Bruto</dt>
                <dd className="tabular mt-0.5 font-medium break-words text-ink">
                  {formatRupiah(totals.bruto)}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[11px] text-muted">Pot PPh</dt>
                <dd className="tabular mt-0.5 font-medium break-words text-ink">
                  {formatRupiah(totals.pph)}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[11px] text-muted">Dibayarkan</dt>
                <dd className="tabular mt-0.5 font-semibold break-words text-primary">
                  {formatRupiah(totals.dibayar)}
                </dd>
              </div>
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
                <Button variant="ghost" size="sm" onClick={() => onPrint(item)}>
                  <Print className="size-3.5" aria-hidden="true" />
                  Cetak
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
 * Tab "Daftar honor" di halaman Administrasi: ringkasan, pencarian, tabel
 * desktop, kartu mobile, paginasi, dan aksi lihat/edit/cetak/hapus.
 */
export function HonorList({
  onCreate,
  onOpenDetail,
  onEdit,
  onDelete,
  onPrint,
}: HonorListProps) {
  const {
    honors,
    loading,
    error,
    refreshHonors,
    referenceError,
    refreshReference,
  } = useHonors()
  const { records } = useRecords()
  const [query, setQuery] = React.useState("")
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState<PageSizeOption>(10)
  const [refreshing, setRefreshing] = React.useState(false)

  const recordById = React.useMemo(
    () => new Map(records.map((record) => [record.ID, record])),
    [records],
  )

  const stats = React.useMemo(() => {
    let penerima = 0
    let bruto = 0
    let pph = 0
    let dibayar = 0
    for (const item of honors) {
      const totals = hitungHonorTotals(item.ROWS)
      penerima += totals.penerima
      bruto += totals.bruto
      pph += totals.pph
      dibayar += totals.dibayar
    }
    return { total: honors.length, penerima, bruto, pph, dibayar }
  }, [honors])

  const filtered = React.useMemo(() => {
    const tokens = query.toLocaleLowerCase("id-ID").trim().split(/\s+/).filter(Boolean)
    const list = honors.filter((item) => {
      if (tokens.length === 0) return true
      const record = recordById.get(item.ID_BAHAN_AJAR)
      const names = item.ROWS.map((row) => `${row.nama} ${row.jabatan} ${row.bank}`).join(" ")
      const haystack = [
        item.JUDUL,
        item.URAIAN,
        item.TANGGAL,
        formatTanggalIndonesia(item.TANGGAL),
        names,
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
      const byTitle = compareText(a.JUDUL, b.JUDUL)
      if (byTitle !== 0) return byTitle
      return compareText(a.ID, b.ID)
    })
  }, [honors, query, recordById])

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
  const emptyButError = Boolean(error && honors.length === 0)

  async function handleRefresh() {
    if (refreshing) return
    setRefreshing(true)
    const [ok] = await Promise.all([
      refreshHonors(),
      referenceError ? refreshReference() : Promise.resolve(true),
    ])
    setRefreshing(false)
    if (!ok) {
      // Pesan kesalahan ditampilkan lewat InlineAlert dari store.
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
            Gagal memuat daftar honor: {error}
            {needsBackendUpdate
              ? " Terapkan ulang appscript-with-deleted-at.txt lalu Deploy > New version agar server mendukung menu Daftar honor."
              : ""}
          </span>
        </InlineAlert>
      )}

      {referenceError && (
        <InlineAlert
          tone="warn"
          className="mb-5"
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void refreshReference()}
              loading={refreshing}
            >
              Muat ulang referensi
            </Button>
          }
        >
          <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">
            Gagal memuat referensi honor: {referenceError} Tarif awal memakai nilai bawaan dan
            nama/NIP pejabat bisa kosong di lembar cetak.
          </span>
        </InlineAlert>
      )}

      {honors.length > 0 && (
        <section
          aria-label="Ringkasan daftar honor"
          className="animate-rise mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3"
        >
          <SummaryCard
            label="Total daftar honor"
            value={stats.total}
            sub={`${stats.total} daftar honor tersimpan`}
            icon={<Print className="size-4.5" aria-hidden="true" />}
            toneClass="bg-primary-soft text-primary"
          />
          <SummaryCard
            label="Penerima honor"
            value={stats.penerima}
            sub={`dari ${stats.total} daftar honor`}
            icon={<CircleCheck className="size-4.5" aria-hidden="true" />}
            toneClass="bg-ok-soft text-ok"
          />
          <SummaryCard
            label="Total dibayarkan"
            value={formatRupiahCompact(stats.dibayar)}
            sub={`Bruto ${formatRupiahCompact(stats.bruto)} · Pot PPh ${formatRupiahCompact(stats.pph)}`}
            icon={<Event className="size-4.5" aria-hidden="true" />}
            toneClass="bg-brass-soft text-brass"
          />
        </section>
      )}

      <div className={cn(PANEL_CLASS, "overflow-hidden")}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2">
            <Print className="size-4.5 text-muted" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-ink">Daftar Honor</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="tabular rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-muted">
              {hasQuery
                ? `${filtered.length} dari ${honors.length} data`
                : `${honors.length} total data`}
            </span>
            <Button
              variant="secondary"
              size="icon"
              onClick={() => void handleRefresh()}
              disabled={refreshing}
              aria-label="Muat ulang daftar honor"
              title="Muat ulang daftar honor"
              className="shrink-0"
            >
              <RefreshCw
                className={cn("size-4", refreshing && "animate-spin")}
                aria-hidden="true"
              />
            </Button>
            <Button size="sm" onClick={onCreate} className="h-9 px-3">
              <Plus className="size-4" aria-hidden="true" />
              Buat daftar honor
            </Button>
          </div>
        </div>

        {loading && honors.length === 0 ? (
          <div
            className="flex flex-col gap-3 p-5"
            aria-label="Memuat daftar honor"
            role="status"
          >
            {[0, 1, 2].map((item) => (
              <div key={item} className="animate-shimmer h-12 rounded-xl" />
            ))}
            <span className="sr-only">Memuat daftar honor...</span>
          </div>
        ) : honors.length === 0 ? (
          emptyButError ? (
            <EmptyState
              icon={<CircleAlert className="size-5" aria-hidden="true" />}
              title="Daftar honor belum dapat dimuat"
              description="Periksa koneksi internet dan pastikan backend Apps Script sudah diperbarui sesuai petunjuk di atas, lalu klik Coba lagi."
            />
          ) : (
            <EmptyState
              icon={<Print className="size-5" aria-hidden="true" />}
              title="Belum ada daftar honor"
              description="Buat daftar honor untuk bahan ajar di database. Pilih bahan ajar, lalu isi penerima dari tim penyusunnya; tarif dan pejabat penanda tangan mengikuti referensi di Pengaturan."
              action={
                <Button onClick={onCreate}>
                  <Plus className="size-4" aria-hidden="true" />
                  Buat daftar honor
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
                  placeholder="Cari judul, uraian, nama penerima, atau prodi..."
                  aria-label="Cari daftar honor"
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
                title="Tidak ada daftar honor yang cocok"
                description="Tidak ada daftar honor yang sesuai dengan pencarian yang diketik."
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
                      <col className="w-[128px]" />
                      <col className="w-[104px]" />
                      <col className="w-[128px]" />
                      <col className="w-[112px]" />
                      <col className="w-[136px]" />
                      <col className="w-[104px]" />
                      <col className="w-[122px]" />
                    </colgroup>
                    <thead>
                      <tr className="border-b border-line bg-surface-2/70 text-xs text-muted">
                        <th scope="col" className="py-3 pr-2 pl-5 font-medium">#</th>
                        <th scope="col" className="px-3 py-3 font-medium">Daftar Honor</th>
                        <th scope="col" className="px-3 py-3 font-medium">Tanggal</th>
                        <th scope="col" className="px-3 py-3 font-medium">Penerima</th>
                        <th scope="col" className="px-3 py-3 font-medium">Jumlah Bruto</th>
                        <th scope="col" className="px-3 py-3 font-medium">Pot PPh</th>
                        <th scope="col" className="px-3 py-3 font-medium">Dibayarkan</th>
                        <th scope="col" className="px-3 py-3 font-medium">Diperbarui</th>
                        <th scope="col" className="py-3 pr-5 pl-3 text-right font-medium">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line text-[13px]">
                      {pageItems.map((item, index) => {
                        const title = item.JUDUL.trim() || "(Tanpa judul)"
                        const rowNumber = startIndex + index + 1
                        const record = recordById.get(item.ID_BAHAN_AJAR)
                        const totals = hitungHonorTotals(item.ROWS)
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
                                title="Lihat detail daftar honor"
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
                              {item.URAIAN.trim() && (
                                <p
                                  className="mt-1.5 line-clamp-1 text-xs text-muted"
                                  title={singleLine(item.URAIAN)}
                                >
                                  {singleLine(item.URAIAN)}
                                </p>
                              )}
                            </td>
                            <td className="px-3 py-3.5">
                              <span className="flex items-start gap-1.5 text-xs leading-relaxed text-ink-soft">
                                <Event
                                  className="mt-0.5 size-3.5 shrink-0 text-muted"
                                  aria-hidden="true"
                                />
                                {formatTanggalIndonesia(item.TANGGAL)}
                              </span>
                            </td>
                            <td className="tabular px-3 py-3.5 text-xs text-ink-soft">
                              {totals.penerima} orang
                            </td>
                            <td className="tabular px-3 py-3.5 text-xs whitespace-nowrap text-ink-soft">
                              {formatRupiah(totals.bruto)}
                            </td>
                            <td className="tabular px-3 py-3.5 text-xs whitespace-nowrap text-ink-soft">
                              {formatRupiah(totals.pph)}
                            </td>
                            <td className="tabular px-3 py-3.5 text-xs font-semibold whitespace-nowrap text-ink">
                              {formatRupiah(totals.dibayar)}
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
                                  aria-label={`Lihat detail daftar honor ${title}`}
                                  title="Lihat detail"
                                  className="text-muted hover:text-ink"
                                >
                                  <Eye className="size-4" aria-hidden="true" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={() => onEdit(item)}
                                  aria-label={`Edit daftar honor ${title}`}
                                  title="Edit"
                                  className="text-muted hover:text-ink"
                                >
                                  <Pencil className="size-4" aria-hidden="true" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={() => onPrint(item)}
                                  aria-label={`Cetak daftar honor ${title}`}
                                  title="Cetak"
                                  className="text-muted hover:text-ink"
                                >
                                  <Print className="size-4" aria-hidden="true" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={() => onDelete(item)}
                                  aria-label={`Hapus daftar honor ${title}`}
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
                <HonorCards
                  items={pageItems}
                  startIndex={startIndex}
                  recordById={recordById}
                  onOpenDetail={onOpenDetail}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onPrint={onPrint}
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
