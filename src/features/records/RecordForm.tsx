import * as React from "react"
import { ArrowBack, CircleAlert, Plus, Trash2 } from "@/components/ui/icon"
import { Button } from "@/components/ui/button"
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls"
import { PANEL_CLASS } from "@/components/ui/misc"
import { friendlyMessage } from "@/lib/api"
import { cn } from "@/lib/cn"
import { digitsOnly, formatNumber, formatPercent } from "@/lib/format"
import { completionOf, parseSkItems } from "@/lib/normalize"
import { bestMatch, type TitleEntry } from "@/lib/similarity"
import {
  JENIS_OPTIONS,
  ND_OPTIONS,
  PRODI_OPTIONS,
  PROGRESS_OPTIONS,
  type BahanAjar,
  type BahanAjarPayload,
  type SkItem,
} from "@/lib/types"

interface SkRow {
  key: number
  year: string
  url: string
}

interface FormState {
  judul: string
  jenis: string
  prodi: string
  progress: string
  nd: string
  terbit: string
  similarity: string
  honor: string
  timEksternal: string
  timPenyusun: string
  catatan: string
  sk: SkRow[]
}

interface RecordFormProps {
  mode: "create" | "edit"
  record?: BahanAjar
  records: BahanAjar[]
  onCancel: () => void
  onSubmit: (payload: BahanAjarPayload) => Promise<void>
  /** Tampilkan tombol kembali + judul halaman (false saat ditempel di menu Tambah). */
  showHeader?: boolean
  backLabel?: string
}

function withCurrent(options: readonly string[], current: string): string[] {
  const value = current.trim()
  if (!value || options.includes(value)) return [...options]
  return [...options, value]
}

function similarityText(value: number): string {
  if (!Number.isFinite(value)) return "0"
  const rounded = Math.round(value * 100) / 100
  return String(rounded)
}

function cleanSimilarityInput(raw: string): string {
  const replaced = raw.replace(/,/g, ".").replace(/[^\d.]/g, "")
  const dot = replaced.indexOf(".")
  if (dot === -1) return replaced.slice(0, 3)
  return `${replaced.slice(0, dot + 1)}${replaced.slice(dot + 1).replace(/\./g, "")}`.slice(0, 6)
}

export function RecordForm({
  mode,
  record,
  records,
  onCancel,
  onSubmit,
  showHeader = true,
  backLabel = "Kembali",
}: RecordFormProps) {
  const nextSkKey = React.useRef(0)
  const makeSkRow = React.useCallback((year = "", url = ""): SkRow => {
    const row = { key: nextSkKey.current, year, url }
    nextSkKey.current += 1
    return row
  }, [])

  const [form, setForm] = React.useState<FormState>(() => {
    if (!record) {
      return {
        judul: "",
        jenis: "",
        prodi: "",
        progress: "Usulan Baru",
        nd: "Belum",
        terbit: "",
        similarity: "0",
        honor: "",
        timEksternal: "",
        timPenyusun: "",
        catatan: "",
        sk: [makeSkRow(String(new Date().getFullYear()), "")],
      }
    }
    const sk = parseSkItems(record.DAFTAR_SK)
    return {
      judul: record.JUDUL,
      jenis: record.JENIS_BAHAN_AJAR,
      prodi: record.PRODI,
      progress: record.PROGRESS_PENULISAN,
      nd: record.ND_KE_KEU,
      terbit: record.SUDAH_TERBIT,
      similarity: similarityText(record.SIMILARITY),
      honor: record.TOTAL_HONOR > 0 ? String(Math.round(record.TOTAL_HONOR)) : "",
      timEksternal: record.TIM_EKSTERNAL_BPPK,
      timPenyusun: record.TIM_PENYUSUN,
      catatan: record.CATATAN,
      sk: sk.length > 0 ? sk.map((item) => makeSkRow(item.year, item.url)) : [makeSkRow("", "")],
    }
  })

  const [simTouched, setSimTouched] = React.useState(mode === "edit")
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [submitError, setSubmitError] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)

  const others = React.useMemo<TitleEntry[]>(
    () =>
      records
        .filter((item) => !record || item.ID !== record.ID)
        .map((item) => ({ id: item.ID, title: item.JUDUL })),
    [records, record],
  )

  const match = React.useMemo(() => bestMatch(form.judul, others), [form.judul, others])

  const setField = React.useCallback(<K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => {
      if (!(key in prev)) return prev
      const next = { ...prev }
      delete next[key as string]
      return next
    })
  }, [])

  function handleJudulChange(value: string) {
    setForm((prev) => {
      const next = { ...prev, judul: value }
      if (mode === "create" && !simTouched) {
        const immediate = bestMatch(value, others)
        next.similarity = immediate ? String(immediate.score) : "0"
      }
      return next
    })
    setErrors((prev) => {
      if (!("judul" in prev)) return prev
      const next = { ...prev }
      delete next.judul
      return next
    })
  }

  function applySuggestion() {
    if (!match) return
    setField("similarity", String(match.score))
    setSimTouched(true)
  }

  function updateSk(key: number, patch: Partial<Pick<SkRow, "year" | "url">>) {
    setForm((prev) => ({
      ...prev,
      sk: prev.sk.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    }))
  }

  function addSk() {
    setForm((prev) => ({ ...prev, sk: [...prev.sk, makeSkRow(String(new Date().getFullYear()), "")] }))
  }

  function removeSk(key: number) {
    setForm((prev) => ({ ...prev, sk: prev.sk.filter((row) => row.key !== key) }))
  }

  const progressDone = form.progress.toLowerCase() === "selesai"
  const ndDone = ["kirim", "tanpa honor"].includes(form.nd.toLowerCase())
  const previewPct = completionOf(form.progress, form.nd)
  const prodiRequired = mode === "create"

  function validate(): { errors: Record<string, string>; sk: SkItem[] } {
    const next: Record<string, string> = {}
    if (!form.judul.trim()) next.judul = "Judul bahan ajar wajib diisi."
    if (!form.jenis.trim()) next.jenis = "Pilih jenis bahan ajar."
    if (prodiRequired && !form.prodi.trim()) next.prodi = "Pilih prodi."
    if (!form.progress.trim()) next.progress = "Pilih status penulisan."
    if (!form.nd.trim()) next.nd = "Pilih status ND ke KEU."

    const simRaw = form.similarity.trim()
    const sim = Number(simRaw)
    if (!simRaw || !Number.isFinite(sim) || sim < 0 || sim > 100) {
      next.similarity = "Isi angka antara 0 dan 100."
    }
    if (form.honor && Number(form.honor) > 999_999_999_999_999) {
      next.honor = "Nominal honor terlalu besar."
    }

    const sk: SkItem[] = form.sk
      .map((row) => ({ year: row.year.trim(), url: row.url.trim() }))
      .filter((row) => row.year || row.url)
    return { errors: next, sk }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const result = validate()
    setErrors(result.errors)
    const errorKeys = Object.keys(result.errors)
    if (errorKeys.length > 0) {
      const firstId = `rf-${errorKeys[0]}`
      window.setTimeout(() => document.getElementById(firstId)?.focus(), 0)
      return
    }

    const payload: BahanAjarPayload = {
      JUDUL: form.judul.trim(),
      SIMILARITY: Math.round(Number(form.similarity) * 100) / 100,
      JENIS_BAHAN_AJAR: form.jenis.trim(),
      PROGRESS_PENULISAN: form.progress.trim(),
      ND_KE_KEU: form.nd.trim(),
      SUDAH_TERBIT: form.terbit.trim(),
      TIM_EKSTERNAL_BPPK: form.timEksternal.trim(),
      TOTAL_HONOR: form.honor ? Number(form.honor) : 0,
      PRODI: form.prodi.trim(),
      DAFTAR_SK: result.sk,
      CATATAN: form.catatan.trim(),
      TIM_PENYUSUN: form.timPenyusun.trim(),
    }

    setBusy(true)
    setSubmitError(null)
    try {
      await onSubmit(payload)
    } catch (err) {
      setSubmitError(friendlyMessage(err))
      setBusy(false)
    }
  }

  const close = () => {
    if (!busy) onCancel()
  }

  const judulError = errors.judul
  const jenisError = errors.jenis
  const prodiError = errors.prodi
  const progressError = errors.progress
  const ndError = errors.nd
  const similarityError = errors.similarity
  const honorError = errors.honor
  const showMatch = match !== null && match.score >= 20

  return (
    <div className={cn("animate-rise mx-auto w-full", showHeader ? "max-w-5xl" : "max-w-none")}>
      {showHeader && (
        <>
          <div className="mb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={close}
              disabled={busy}
              className="-ml-2 text-muted hover:text-ink"
            >
              <ArrowBack className="size-4" aria-hidden="true" />
              {backLabel}
            </Button>
          </div>
          <div className="mb-6">
            <p className="text-xs font-medium text-muted">
              {mode === "create" ? "Menu Tambah" : "Detail bahan ajar"}
            </p>
            <h1 className="font-display mt-1 text-[1.85rem] leading-[1.15] font-semibold tracking-[-0.01em] text-ink sm:text-[2.1rem]">
              {mode === "create" ? "Tambah bahan ajar" : "Edit bahan ajar"}
            </h1>
            <p className="mt-2 max-w-[64ch] text-pretty text-sm leading-relaxed text-muted">
              {mode === "create"
                ? "Isi identitas dan status penyusunan. Tanda * menandai kolom wajib."
                : "Perubahan disimpan langsung ke Google Sheets dan tercatat di riwayat."}
            </p>
          </div>
        </>
      )}

      {submitError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl bg-danger-soft px-3.5 py-3 text-[13px] leading-relaxed text-danger"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">{submitError}</span>
        </div>
      )}

      <form id="record-form" onSubmit={handleSubmit} noValidate>
        <div className="flex flex-col gap-5">
          <section aria-labelledby="rf-section-identitas" className={cn(PANEL_CLASS, "p-5 sm:p-6")}>
            <div className="mb-4 flex items-center gap-2">
              <span className="h-3.5 w-1 rounded-full bg-brass-bright" aria-hidden="true" />
              <h2 id="rf-section-identitas" className="text-[13px] font-semibold text-ink">
                Identitas bahan ajar
              </h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Judul"
                htmlFor="rf-judul"
                required
                error={judulError}
                className="sm:col-span-2"
              >
                <Textarea
                  id="rf-judul"
                  value={form.judul}
                  onChange={(event) => handleJudulChange(event.target.value)}
                  placeholder="Contoh: Akuntansi Sektor Publik: Teori dan Praktik"
                  rows={2}
                  invalid={Boolean(judulError)}
                  aria-describedby={judulError ? "rf-judul-error" : undefined}
                  className="min-h-[64px]"
                />
              </Field>

              <Field label="Jenis bahan ajar" htmlFor="rf-jenis" required error={jenisError}>
                <Select
                  id="rf-jenis"
                  value={form.jenis}
                  onChange={(event) => setField("jenis", event.target.value)}
                  invalid={Boolean(jenisError)}
                  aria-describedby={jenisError ? "rf-jenis-error" : undefined}
                >
                  <option value="" disabled>
                    Pilih jenis...
                  </option>
                  {withCurrent(JENIS_OPTIONS, form.jenis).map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field
                label="Prodi"
                htmlFor="rf-prodi"
                required={prodiRequired}
                error={prodiError}
                hint={
                  prodiRequired
                    ? undefined
                    : "Opsional saat mengedit. Pilih Tanpa prodi bila belum ditentukan."
                }
              >
                <Select
                  id="rf-prodi"
                  value={form.prodi}
                  onChange={(event) => setField("prodi", event.target.value)}
                  invalid={Boolean(prodiError)}
                  aria-describedby={
                    prodiError ? "rf-prodi-error" : prodiRequired ? undefined : "rf-prodi-hint"
                  }
                >
                  <option value="" disabled={prodiRequired}>
                    {prodiRequired ? "Pilih prodi..." : "Tanpa prodi"}
                  </option>
                  {withCurrent(PRODI_OPTIONS, form.prodi).map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </section>

          <section aria-labelledby="rf-section-status" className={cn(PANEL_CLASS, "p-5 sm:p-6")}>
            <div className="mb-4 flex items-center gap-2">
              <span className="h-3.5 w-1 rounded-full bg-brass-bright" aria-hidden="true" />
              <h2 id="rf-section-status" className="text-[13px] font-semibold text-ink">
                Status penulisan dan administrasi
              </h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Progress penulisan" htmlFor="rf-progress" required error={progressError}>
                <Select
                  id="rf-progress"
                  value={form.progress}
                  onChange={(event) => setField("progress", event.target.value)}
                  invalid={Boolean(progressError)}
                  aria-describedby={progressError ? "rf-progress-error" : undefined}
                >
                  {withCurrent(PROGRESS_OPTIONS, form.progress).map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="ND ke KEU" htmlFor="rf-nd" required error={ndError}>
                <Select
                  id="rf-nd"
                  value={form.nd}
                  onChange={(event) => setField("nd", event.target.value)}
                  invalid={Boolean(ndError)}
                  aria-describedby={ndError ? "rf-nd-error" : undefined}
                >
                  {withCurrent(ND_OPTIONS, form.nd).map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </Select>
              </Field>

              <div className="rounded-xl border border-line bg-surface-2 px-4 py-3.5 sm:col-span-2">
                <div className="flex items-center gap-4">
                  <div className="shrink-0">
                    <p className="text-[11px] font-medium text-muted">Penyelesaian</p>
                    <p className="tabular font-display text-[1.7rem] leading-tight font-semibold text-ink">
                      {formatPercent(previewPct)}
                    </p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-line/70">
                      <div
                        className={cn(
                          "h-full transition-[width] duration-300",
                          progressDone ? "bg-ok" : "bg-transparent",
                        )}
                        style={{ width: progressDone ? "50%" : "0%" }}
                      />
                      <div
                        className={cn(
                          "h-full transition-[width] duration-300",
                          ndDone ? "bg-brass-bright" : "bg-transparent",
                        )}
                        style={{ width: ndDone ? "50%" : "0%" }}
                      />
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-pretty text-muted">
                      Dihitung otomatis oleh server: 50% bila progress Selesai, ditambah 50% bila ND
                      Kirim atau Tanpa Honor.
                    </p>
                  </div>
                </div>
              </div>

              <Field
                label="Similarity"
                htmlFor="rf-similarity"
                required
                error={similarityError}
                hint="Skor kemiripan judul 0-100. Terisi otomatis saat judul diketik; bisa diubah manual."
              >
                <div className="relative">
                  <Input
                    id="rf-similarity"
                    value={form.similarity}
                    onChange={(event) => {
                      setSimTouched(true)
                      setField("similarity", cleanSimilarityInput(event.target.value))
                    }}
                    onBlur={() => {
                      const n = Number(form.similarity)
                      if (form.similarity.trim() !== "" && Number.isFinite(n)) {
                        setField("similarity", similarityText(n))
                      }
                    }}
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="0"
                    invalid={Boolean(similarityError)}
                    aria-describedby={
                      similarityError ? "rf-similarity-error" : "rf-similarity-hint"
                    }
                    className="pr-9"
                  />
                  <span
                    className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted"
                    aria-hidden="true"
                  >
                    %
                  </span>
                </div>
                {showMatch && match && (
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-lg bg-brass-soft px-3 py-2 text-xs leading-relaxed text-brass">
                    <span className="min-w-0">
                      Judul paling mirip:{" "}
                      <span className="font-semibold">"{match.entry.title}"</span> ({match.score}%).
                      {mode === "create" && !simTouched ? " Nilai terisi otomatis." : null}
                    </span>
                    {String(match.score) !== form.similarity && (
                      <button
                        type="button"
                        onClick={applySuggestion}
                        className="shrink-0 rounded font-semibold underline underline-offset-2 hover:no-underline"
                      >
                        Pakai {match.score}%
                      </button>
                    )}
                  </div>
                )}
              </Field>

              <Field
                label="Total honor"
                htmlFor="rf-honor"
                error={honorError}
                hint="Isi 0 atau kosongkan bila tanpa honor."
              >
                <div className="relative">
                  <span
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-medium text-muted"
                    aria-hidden="true"
                  >
                    Rp
                  </span>
                  <Input
                    id="rf-honor"
                    value={form.honor ? formatNumber(Number(form.honor)) : ""}
                    onChange={(event) => setField("honor", digitsOnly(event.target.value))}
                    onBlur={() => {
                      if (form.honor) setField("honor", String(Number(form.honor)))
                    }}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="0"
                    invalid={Boolean(honorError)}
                    aria-describedby={honorError ? "rf-honor-error" : "rf-honor-hint"}
                    className="pl-9 tabular"
                  />
                </div>
              </Field>

              <Field
                label="Sudah terbit"
                htmlFor="rf-terbit"
                hint='Teks bebas, mis. "Sudah terbit (ISBN 978-...)". Kosongkan jika belum terbit.'
                className="sm:col-span-2"
              >
                <Input
                  id="rf-terbit"
                  value={form.terbit}
                  onChange={(event) => setField("terbit", event.target.value)}
                  placeholder="Belum terbit"
                  aria-describedby="rf-terbit-hint"
                  autoComplete="off"
                />
              </Field>

              <Field
                label="Tim eksternal BPPK"
                htmlFor="rf-tim-eksternal"
                className="sm:col-span-2"
              >
                <Input
                  id="rf-tim-eksternal"
                  value={form.timEksternal}
                  onChange={(event) => setField("timEksternal", event.target.value)}
                  placeholder="Nama anggota tim eksternal (opsional)"
                  autoComplete="off"
                />
              </Field>
            </div>
          </section>

          <section aria-labelledby="rf-section-penyusun" className={cn(PANEL_CLASS, "p-5 sm:p-6")}>
            <div className="mb-4 flex items-center gap-2">
              <span className="h-3.5 w-1 rounded-full bg-brass-bright" aria-hidden="true" />
              <h2 id="rf-section-penyusun" className="text-[13px] font-semibold text-ink">
                Penyusun, berkas SK, dan catatan
              </h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Tim penyusun" htmlFor="rf-tim-penyusun" className="sm:col-span-2">
                <Textarea
                  id="rf-tim-penyusun"
                  value={form.timPenyusun}
                  onChange={(event) => setField("timPenyusun", event.target.value)}
                  placeholder="Nama penyusun, dipisahkan koma atau baris baru (opsional)"
                  rows={2}
                />
              </Field>

              <div className="flex flex-col gap-2 sm:col-span-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] leading-5 font-medium text-ink">Berkas SK</span>
                  <Button variant="secondary" size="sm" onClick={addSk}>
                    <Plus className="size-3.5" aria-hidden="true" />
                    Tambah SK
                  </Button>
                </div>
                <p className="-mt-1 text-xs leading-relaxed text-muted">
                  Tambahkan tahun dan tautan berkas SK. Baris yang tahun dan tautannya kosong akan
                  diabaikan.
                </p>
                {form.sk.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-line-strong px-3 py-4 text-center text-xs text-muted">
                    Belum ada berkas SK. Klik "Tambah SK" untuk menambahkan.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {form.sk.map((row, index) => (
                      <div
                        key={row.key}
                        className="grid grid-cols-[88px_minmax(0,1fr)_36px] items-center gap-2"
                      >
                        <Input
                          value={row.year}
                          onChange={(event) => updateSk(row.key, { year: event.target.value })}
                          placeholder="Tahun"
                          aria-label={`Tahun SK baris ${index + 1}`}
                          inputMode="numeric"
                          maxLength={12}
                          autoComplete="off"
                          className="h-9 px-2.5 text-center text-xs"
                        />
                        <Input
                          value={row.url}
                          onChange={(event) => updateSk(row.key, { url: event.target.value })}
                          placeholder="https://drive.google.com/..."
                          aria-label={`Tautan SK baris ${index + 1}`}
                          inputMode="url"
                          autoComplete="off"
                          spellCheck={false}
                          className="h-9 text-xs"
                        />
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => removeSk(row.key)}
                          aria-label={`Hapus SK baris ${index + 1}`}
                          className="text-muted hover:text-danger"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Field label="Catatan" htmlFor="rf-catatan" className="sm:col-span-2">
                <Textarea
                  id="rf-catatan"
                  value={form.catatan}
                  onChange={(event) => setField("catatan", event.target.value)}
                  placeholder="Catatan tambahan untuk bahan ajar ini (opsional)"
                  rows={3}
                />
              </Field>
            </div>
          </section>
        </div>

        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-xs leading-relaxed text-muted">
            {mode === "create"
              ? "Data baru langsung masuk ke database utama setelah disimpan."
              : "Perubahan langsung tersimpan ke Google Sheets dan tercatat di riwayat."}
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
            <Button
              variant="secondary"
              onClick={close}
              disabled={busy}
              className="w-full sm:w-auto"
            >
              Batal
            </Button>
            <Button
              type="submit"
              form="record-form"
              loading={busy}
              className="w-full sm:w-auto"
            >
              {busy
                ? "Menyimpan..."
                : mode === "create"
                  ? "Simpan bahan ajar"
                  : "Simpan perubahan"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
