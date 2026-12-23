import * as React from "react"
import { ArrowBack, Eye, LibraryBig, Plus, Search, X } from "@/components/ui/icon"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/form-controls"
import { EmptyState, PANEL_CLASS } from "@/components/ui/misc"
import { Pagination, type PageSizeOption } from "@/components/ui/pagination"
import { cn } from "@/lib/cn"
import type { BahanAjar, Checklist } from "@/lib/types"
import { useChecklists } from "@/store/checklist-store"
import { useRecords } from "@/store/records-store"

const PAGE_SIZE_OPTIONS: PageSizeOption[] = [10, 25, 50, "all"]

function compareText(a: string, b: string): number {
  return a.localeCompare(b, "id-ID", { numeric: true, sensitivity: "base" })
}

function singleLine(value: string): string {
  return value.replace(/\s+/g, " ").trim()
}

function prodiList(value: string): string[] {
  return Array.from(new Set(value.split(",").map((part) => part.trim()).filter(Boolean)))
}

interface ChecklistPickProps {
  onBack: () => void
  onSelect: (record: BahanAjar) => void
  onOpenExisting: (checklist: Checklist) => void
}

/**
 * Langkah pertama "Buat checklist": pilih bahan ajar dari database.
 * Judul & nama penulis akan diambil otomatis dari record yang dipilih.
 * Bahan ajar yang sudah punya checklist diarahkan ke checklist yang ada.
 */
export function ChecklistPick({ onBack, onSelect, onOpenExisting }: ChecklistPickProps) {
  const { records } = useRecords()
  const { checklists } = useChecklists()
  const [query, setQuery] = React.useState("")
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState<PageSizeOption>(10)

  const checklistByRecord = React.useMemo(() => {
    const map = new Map<string, Checklist>()
    for (const item of checklists) {
      if (item.ID_BAHAN_AJAR && !map.has(item.ID_BAHAN_AJAR)) map.set(item.ID_BAHAN_AJAR, item)
    }
    return map
  }, [checklists])

  const filtered = React.useMemo(() => {
    const tokens = query.toLocaleLowerCase("id-ID").trim().split(/\s+/).filter(Boolean)
    const list = records.filter((record) => {
      if (tokens.length === 0) return true
      const haystack = [
        record.JUDUL,
        record.JENIS_BAHAN_AJAR,
        record.PRODI,
        record.TIM_PENYUSUN,
        record.TIM_EKSTERNAL_BPPK,
        record.ID,
      ]
        .join(" \n ")
        .toLocaleLowerCase("id-ID")
      return tokens.every((token) => haystack.includes(token))
    })
    return [...list].sort((a, b) => {
      const byTitle = compareText(a.JUDUL, b.JUDUL)
      if (byTitle !== 0) return byTitle
      return compareText(a.ID, b.ID)
    })
  }, [records, query])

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

  return (
    <div className="animate-rise mx-auto w-full max-w-5xl">
      <div className="mb-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="-ml-2 text-muted hover:text-ink"
        >
          <ArrowBack className="size-4" aria-hidden="true" />
          Kembali ke daftar checklist
        </Button>
      </div>

      <div className="mb-6">
        <p className="text-xs font-medium text-muted">Administrasi · Daftar checklist</p>
        <h1 className="font-display mt-1 text-[1.85rem] leading-[1.15] font-semibold tracking-[-0.01em] text-ink sm:text-[2.1rem]">
          Pilih Bahan Ajar
        </h1>
        <p className="mt-2 max-w-[70ch] text-pretty text-sm leading-relaxed text-muted">
          Pilih bahan ajar dari database untuk diisi checklist kelengkapannya. Judul terisi
          otomatis dari data Bahan Ajar; nama penulis, reviewer keilmuan, editor, dan editor tata
          letak dipilih dari tim bahan ajar tersebut (boleh lebih dari satu orang).
        </p>
      </div>

      <div className={cn(PANEL_CLASS, "overflow-hidden")}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2">
            <LibraryBig className="size-4.5 text-muted" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-ink">Bahan Ajar di Database</h2>
          </div>
          <span className="tabular rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-muted">
            {hasQuery
              ? `${filtered.length} dari ${records.length} data`
              : `${records.length} total data`}
          </span>
        </div>

        {records.length === 0 ? (
          <EmptyState
            icon={<LibraryBig className="size-5" aria-hidden="true" />}
            title="Belum ada bahan ajar di database"
            description="Tambahkan bahan ajar terlebih dahulu lewat menu Tambah, lalu kembali ke sini untuk membuat checklist."
            action={
              <Button variant="secondary" onClick={onBack}>
                Kembali ke daftar checklist
              </Button>
            }
          />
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
                  placeholder="Cari judul, jenis, prodi, atau penyusun..."
                  aria-label="Cari bahan ajar untuk checklist"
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
                title="Tidak ada bahan ajar yang cocok"
                description="Tidak ada bahan ajar yang sesuai dengan pencarian yang diketik."
                action={
                  <Button variant="secondary" onClick={() => setQuery("")}>
                    Reset pencarian
                  </Button>
                }
              />
            ) : (
              <>
                <ul className="flex flex-col gap-3 p-4 sm:p-5">
                  {pageItems.map((record, index) => {
                    const title = record.JUDUL || "(Tanpa judul)"
                    const existing = checklistByRecord.get(record.ID)
                    const rowNumber = startIndex + index + 1
                    return (
                      <li
                        key={record.ID}
                        className="rounded-xl border border-line bg-surface p-4"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start gap-2">
                              <span className="tabular mt-0.5 w-5 shrink-0 text-xs font-medium text-muted">
                                {rowNumber}
                              </span>
                              <p className="line-clamp-2 text-sm leading-snug font-semibold text-ink">
                                {title}
                              </p>
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1 sm:pl-7">
                              {record.JENIS_BAHAN_AJAR && (
                                <Badge tone="primary">{record.JENIS_BAHAN_AJAR}</Badge>
                              )}
                              {prodiList(record.PRODI).map((part) => (
                                <Badge key={part} tone="neutral">
                                  {part}
                                </Badge>
                              ))}
                              {existing && <Badge tone="brass">Sudah ada checklist</Badge>}
                            </div>
                            <p
                              className="mt-1.5 text-xs leading-relaxed text-muted sm:pl-7"
                              title={record.TIM_PENYUSUN || undefined}
                            >
                              Penyusun:{" "}
                              <span className="font-medium text-ink-soft">
                                {singleLine(record.TIM_PENYUSUN) || "-"}
                              </span>
                            </p>
                          </div>
                          <div className="shrink-0 sm:pl-3">
                            {existing ? (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => onOpenExisting(existing)}
                                aria-label={`Lihat checklist ${title}`}
                              >
                                <Eye className="size-3.5" aria-hidden="true" />
                                Lihat checklist
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                onClick={() => onSelect(record)}
                                aria-label={`Pilih ${title}`}
                              >
                                <Plus className="size-3.5" aria-hidden="true" />
                                Pilih
                              </Button>
                            )}
                          </div>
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
          </>
        )}
      </div>
    </div>
  )
}
