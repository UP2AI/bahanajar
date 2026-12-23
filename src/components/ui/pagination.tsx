import { ChevronLeft, ChevronRight } from "@/components/ui/icon"
import { cn } from "@/lib/cn"
import { Select } from "./form-controls"

type PageToken = number | "gap"

function pageTokens(current: number, total: number): PageToken[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const wanted = new Set<number>([1, total, current - 1, current, current + 1])
  const sorted = [...wanted].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b)
  const out: PageToken[] = []
  sorted.forEach((p, index) => {
    if (index > 0 && p - sorted[index - 1] > 1) out.push("gap")
    out.push(p)
  })
  return out
}

export type PageSizeOption = number | "all"

export interface PaginationProps {
  page: number
  totalPages: number
  totalItems: number
  rangeStart: number
  rangeEnd: number
  onPageChange: (page: number) => void
  pageSize?: PageSizeOption
  pageSizeOptions?: PageSizeOption[]
  onPageSizeChange?: (size: PageSizeOption) => void
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  rangeStart,
  rangeEnd,
  onPageChange,
  pageSize,
  pageSizeOptions = [10, 25, 50, "all"],
  onPageSizeChange,
}: PaginationProps) {
  if (totalItems === 0) return null
  const tokens = pageTokens(page, Math.max(1, totalPages))
  const go = (next: number) => {
    const clamped = Math.max(1, Math.min(totalPages, next))
    if (clamped !== page) onPageChange(clamped)
  }

  return (
    <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
        <span className="tabular">
          Menampilkan <span className="font-semibold text-ink-soft">{rangeStart}</span>-
          <span className="font-semibold text-ink-soft">{rangeEnd}</span> dari{" "}
          <span className="font-semibold text-ink-soft">{totalItems}</span> data
        </span>
        {pageSize !== undefined && onPageSizeChange && (
          <label className="flex items-center gap-2">
            <span>Baris</span>
            <Select
              aria-label="Jumlah baris per halaman"
              value={String(pageSize)}
              onChange={(event) =>
                onPageSizeChange(event.target.value === "all" ? "all" : Number(event.target.value))
              }
              className="h-8 rounded-lg pr-8 pl-2.5 text-xs"
              wrapperClassName="w-auto"
            >
              {pageSizeOptions.map((option) => (
                <option key={option} value={String(option)}>
                  {option === "all" ? "Semua" : option}
                </option>
              ))}
            </Select>
          </label>
        )}
      </div>

      <nav className="flex items-center gap-2" aria-label="Navigasi halaman">
        <span className="mr-auto text-xs text-muted sm:hidden">
          Hal {page} dari {Math.max(1, totalPages)}
        </span>
        <button
          type="button"
          onClick={() => go(page - 1)}
          disabled={page <= 1}
          aria-label="Halaman sebelumnya"
          className="flex size-8 items-center justify-center rounded-lg border border-line-strong text-ink-soft transition-colors hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>
        <div className="hidden items-center gap-1 sm:flex">
          {tokens.map((token, index) =>
            token === "gap" ? (
              <span key={`gap-${index}`} className="px-1 text-xs text-muted" aria-hidden="true">
                ...
              </span>
            ) : (
              <button
                key={token}
                type="button"
                onClick={() => go(token)}
                aria-label={`Halaman ${token}`}
                aria-current={token === page ? "page" : undefined}
                className={cn(
                  "tabular flex size-8 items-center justify-center rounded-lg text-xs font-semibold transition-colors",
                  token === page
                    ? "bg-primary text-on-primary"
                    : "text-ink-soft hover:bg-surface-2",
                )}
              >
                {token}
              </button>
            ),
          )}
        </div>
        <button
          type="button"
          onClick={() => go(page + 1)}
          disabled={page >= totalPages}
          aria-label="Halaman berikutnya"
          className="flex size-8 items-center justify-center rounded-lg border border-line-strong text-ink-soft transition-colors hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </nav>
    </div>
  )
}
