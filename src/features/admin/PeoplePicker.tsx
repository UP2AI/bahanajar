import * as React from "react"
import { Plus, Search, X } from "@/components/ui/icon"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/form-controls"
import { cn } from "@/lib/cn"
import { dedupeNames, normalizeNameKey } from "@/lib/names"

interface PeoplePickerProps {
  id: string
  label: string
  hint?: React.ReactNode
  /**
   * Nama-nama dari tim bahan ajar yang dipilih (kolom TIM_PENYUSUN record).
   * Hanya daftar ini yang ditawarkan — bukan gabungan tim seluruh bahan ajar.
   */
  options: readonly string[]
  selected: string[]
  onChange: (next: string[]) => void
  className?: string
}

/**
 * Pemilih beberapa orang dari daftar tim bahan ajar yang sedang diisi checklist-nya.
 * Nama terpilih tampil sebagai chip (bisa dihapus); daftar tim bisa dicari dan
 * dicentang lebih dari satu. Tidak ada pilihan yang terisi otomatis.
 */
export function PeoplePicker({
  id,
  label,
  hint,
  options,
  selected,
  onChange,
  className,
}: PeoplePickerProps) {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")

  const selectedKeys = React.useMemo(
    () => new Set(selected.map((name) => normalizeNameKey(name))),
    [selected],
  )

  // Tim bahan ajar + nama yang sudah tersimpan (mis. dari checklist lama) agar tetap bisa diubah.
  const optionNames = React.useMemo(
    () => dedupeNames([...options, ...selected]),
    [options, selected],
  )

  const visibleNames = React.useMemo(() => {
    const token = query.trim().toLocaleLowerCase("id-ID")
    if (!token) return optionNames
    return optionNames.filter((name) => name.toLocaleLowerCase("id-ID").includes(token))
  }, [optionNames, query])

  function removeSelected(name: string) {
    const key = normalizeNameKey(name)
    onChange(selected.filter((item) => normalizeNameKey(item) !== key))
  }

  function toggleName(name: string) {
    const key = normalizeNameKey(name)
    if (selectedKeys.has(key)) {
      onChange(selected.filter((item) => normalizeNameKey(item) !== key))
    } else {
      onChange([...selected, name])
    }
  }

  return (
    <div id={id} className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <span id={`${id}-label`} className="text-[13px] leading-5 font-medium text-ink">
        {label}
      </span>
      <div
        role="group"
        aria-labelledby={`${id}-label`}
        className="rounded-lg border border-line-strong bg-surface p-2"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {selected.length === 0 ? (
            <span className="px-1 py-1 text-xs text-muted">Belum ada yang dipilih.</span>
          ) : (
            selected.map((name) => (
              <span
                key={name}
                className="inline-flex max-w-full items-center gap-1 rounded-full bg-primary-soft py-0.5 pr-1 pl-2.5 text-xs font-medium text-primary"
              >
                <span className="truncate">{name}</span>
                <button
                  type="button"
                  onClick={() => removeSelected(name)}
                  aria-label={`Hapus ${name}`}
                  title={`Hapus ${name}`}
                  className="flex size-5 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-primary/15"
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </span>
            ))
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls={`${id}-panel`}
            className="h-7 px-2.5 text-xs"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            {open ? "Tutup daftar" : "Pilih nama"}
          </Button>
        </div>

        {open && (
          <div id={`${id}-panel`} className="mt-2 rounded-xl border border-line bg-surface-2/50 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-ink">
                Nama tim bahan ajar{optionNames.length > 0 ? ` (${optionNames.length})` : ""}
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded px-1.5 py-0.5 text-[11px] font-semibold text-primary transition-colors hover:bg-primary-soft"
              >
                Selesai
              </button>
            </div>

            {optionNames.length === 0 ? (
              <p className="mt-2 text-xs leading-relaxed text-muted">
                Tim bahan ajar ini belum memiliki daftar nama karena kolom Tim Penyusun pada data
                Bahan Ajar masih kosong. Lengkapi data Bahan Ajar terlebih dahulu.
              </p>
            ) : (
              <>
                <div className="relative mt-2">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <Input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Cari nama di tim..."
                    aria-label={`Cari nama untuk ${label}`}
                    autoComplete="off"
                    autoFocus
                    className="h-9 pl-8 text-xs"
                  />
                </div>
                {visibleNames.length === 0 ? (
                  <p className="mt-2 text-xs leading-relaxed text-muted">
                    Tidak ada nama di tim yang cocok dengan pencarian.
                  </p>
                ) : (
                  <ul className="thin-scroll mt-2 flex max-h-48 flex-col gap-0.5 overflow-y-auto pr-1">
                    {visibleNames.map((name) => (
                      <li key={name}>
                        <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] leading-snug text-ink transition-colors hover:bg-surface">
                          <input
                            type="checkbox"
                            checked={selectedKeys.has(normalizeNameKey(name))}
                            onChange={() => toggleName(name)}
                            className="size-4 shrink-0 accent-primary"
                          />
                          <span className="min-w-0 break-words">{name}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
            <p className="mt-2 border-t border-line pt-2 text-[11px] leading-relaxed text-muted">
              Daftar ini berasal dari kolom Tim Penyusun pada data Bahan Ajar yang dipilih.
              Centang satu atau beberapa nama.
            </p>
          </div>
        )}
      </div>
      {hint && <p className="text-xs leading-relaxed text-muted">{hint}</p>}
    </div>
  )
}
