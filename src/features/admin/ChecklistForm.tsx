import * as React from "react"
import { ArrowBack, Check, CircleAlert, X } from "@/components/ui/icon"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, Input, Textarea } from "@/components/ui/form-controls"
import { PANEL_CLASS } from "@/components/ui/misc"
import { friendlyMessage } from "@/lib/api"
import { cn } from "@/lib/cn"
import {
  CHECKLIST_ITEMS,
  CHECKLIST_SECTIONS,
  checklistProgress,
  cloneChecklistItems,
  sectionProgress,
} from "@/lib/checklist"
import { dedupeNames } from "@/lib/names"
import type {
  BahanAjar,
  ChecklistItemState,
  ChecklistItemStatus,
  ChecklistPayload,
} from "@/lib/types"
import { PeoplePicker } from "./PeoplePicker"

interface FormState {
  mataKuliah: string
  judul: string
}

interface ChecklistFormProps {
  mode: "create" | "edit"
  /** Nilai awal: dari record terpilih (create) atau checklist yang diedit (edit). */
  initial: ChecklistPayload
  sourceRecord?: BahanAjar | null
  /** Nama-nama dari tim bahan ajar terpilih (TIM_PENYUSUN) untuk pilihan orang. */
  teamNames: readonly string[]
  backLabel: string
  onCancel: () => void
  onSubmit: (payload: ChecklistPayload) => Promise<void>
}

type MarkStatus = Exclude<ChecklistItemStatus, "">

/**
 * Formulir checklist kelengkapan (halaman penuh): identitas checklist + 24 butir
 * dalam 3 bagian sesuai template. Nilai awal Judul & Nama Penulis berasal dari
 * data Bahan Ajar, sisanya diisi pengguna.
 */
export function ChecklistForm({
  mode,
  initial,
  sourceRecord,
  teamNames,
  backLabel,
  onCancel,
  onSubmit,
}: ChecklistFormProps) {
  const [form, setForm] = React.useState<FormState>(() => ({
    mataKuliah: initial.MATA_KULIAH,
    judul: initial.JUDUL,
  }))
  const [penulis, setPenulis] = React.useState<string[]>(() => dedupeNames(initial.NAMA_PENULIS))
  const [reviewer, setReviewer] = React.useState<string[]>(() =>
    dedupeNames(initial.REVIEWER_KEILMUAN),
  )
  const [editor, setEditor] = React.useState<string[]>(() => dedupeNames(initial.EDITOR))
  const [editorTataLetak, setEditorTataLetak] = React.useState<string[]>(() =>
    dedupeNames(initial.EDITOR_TATA_LETAK),
  )
  const [items, setItems] = React.useState<Record<string, ChecklistItemState>>(() =>
    cloneChecklistItems(initial.ITEMS),
  )
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [submitError, setSubmitError] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)

  const progress = React.useMemo(() => checklistProgress(items), [items])

  const setField = React.useCallback(<K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }, [])

  function handleJudulChange(value: string) {
    setForm((prev) => ({ ...prev, judul: value }))
    setErrors((prev) => {
      if (!("judul" in prev)) return prev
      const next = { ...prev }
      delete next.judul
      return next
    })
  }

  function toggleStatus(key: string, status: MarkStatus) {
    setItems((prev) => {
      const current = prev[key] ?? { status: "" as ChecklistItemStatus, komentar: "" }
      return {
        ...prev,
        [key]: { ...current, status: current.status === status ? "" : status },
      }
    })
  }

  function setComment(key: string, komentar: string) {
    setItems((prev) => {
      const current = prev[key] ?? { status: "" as ChecklistItemStatus, komentar: "" }
      return { ...prev, [key]: { ...current, komentar } }
    })
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return

    const nextErrors: Record<string, string> = {}
    if (!form.judul.trim()) nextErrors.judul = "Judul bahan ajar wajib diisi."
    setErrors(nextErrors)
    if (nextErrors.judul) {
      window.setTimeout(() => document.getElementById("cf-judul")?.focus(), 0)
      return
    }

    const payload: ChecklistPayload = {
      ID_BAHAN_AJAR: initial.ID_BAHAN_AJAR,
      MATA_KULIAH: form.mataKuliah.trim(),
      JUDUL: form.judul.trim(),
      NAMA_PENULIS: dedupeNames(penulis),
      REVIEWER_KEILMUAN: dedupeNames(reviewer),
      EDITOR: dedupeNames(editor),
      EDITOR_TATA_LETAK: dedupeNames(editorTataLetak),
      ITEMS: Object.fromEntries(
        CHECKLIST_ITEMS.map((item) => {
          const state = items[item.key]
          return [
            item.key,
            { status: state?.status ?? "", komentar: (state?.komentar ?? "").trim() },
          ]
        }),
      ),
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

  const handleCancel = () => {
    if (!busy) onCancel()
  }

  const judulError = errors.judul

  return (
    <div className="animate-rise mx-auto w-full max-w-5xl">
      <div className="mb-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleCancel}
          disabled={busy}
          className="-ml-2 text-muted hover:text-ink"
        >
          <ArrowBack className="size-4" aria-hidden="true" />
          {backLabel}
        </Button>
      </div>

      <div className="mb-6">
        <p className="text-xs font-medium text-muted">Administrasi · Daftar checklist</p>
        <h1 className="font-display mt-1 text-[1.85rem] leading-[1.15] font-semibold tracking-[-0.01em] text-ink sm:text-[2.1rem]">
          {mode === "create" ? "Buat checklist kelengkapan" : "Edit checklist kelengkapan"}
        </h1>
        <p className="mt-2 max-w-[70ch] text-pretty text-sm leading-relaxed text-muted">
          Judul terisi otomatis dari data Bahan Ajar. Nama Penulis, Reviewer Keilmuan, Editor, dan
          Editor Tata Letak dipilih dari tim bahan ajar ini (kolom Tim Penyusun), boleh lebih dari
          satu orang. Tandai tiap butir checklist dengan Ada atau Tidak Ada; sisanya kamu isi
          sendiri.
        </p>
      </div>

      {submitError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl bg-danger-soft px-3.5 py-3 text-[13px] leading-relaxed text-danger"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">{submitError}</span>
        </div>
      )}

      <form id="checklist-form" onSubmit={handleSubmit} noValidate>
        <div className="flex flex-col gap-5">
          <section
            aria-labelledby="cf-section-identitas"
            className={cn(PANEL_CLASS, "p-5 sm:p-6")}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="h-3.5 w-1 rounded-full bg-brass-bright" aria-hidden="true" />
                <h2 id="cf-section-identitas" className="text-[13px] font-semibold text-ink">
                  Identitas checklist
                </h2>
              </div>
              {sourceRecord && (
                <div className="flex flex-wrap items-center gap-1">
                  {sourceRecord.JENIS_BAHAN_AJAR && (
                    <Badge tone="neutral">{sourceRecord.JENIS_BAHAN_AJAR}</Badge>
                  )}
                  {sourceRecord.PRODI && <Badge tone="primary">{sourceRecord.PRODI}</Badge>}
                  <span className="text-[11px] text-muted">dari data Bahan Ajar</span>
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Judul Buku Ajar/Modul Ajar/Diktat"
                htmlFor="cf-judul"
                required
                error={judulError}
                hint="Terisi otomatis dari data Bahan Ajar; bisa disesuaikan."
                className="sm:col-span-2"
              >
                <Textarea
                  id="cf-judul"
                  value={form.judul}
                  onChange={(event) => handleJudulChange(event.target.value)}
                  placeholder="Judul buku ajar/modul ajar/diktat"
                  rows={2}
                  invalid={Boolean(judulError)}
                  aria-describedby={judulError ? "cf-judul-error" : "cf-judul-hint"}
                  autoComplete="off"
                  className="min-h-[64px]"
                />
              </Field>

              <PeoplePicker
                id="cf-penulis"
                label="Nama Penulis"
                options={teamNames}
                selected={penulis}
                onChange={setPenulis}
                hint="Pilih satu atau lebih nama dari tim bahan ajar ini. Tidak ada yang terpilih otomatis."
                className="sm:col-span-2"
              />

              <Field label="Nama Mata Kuliah Terkait" htmlFor="cf-mata-kuliah">
                <Input
                  id="cf-mata-kuliah"
                  value={form.mataKuliah}
                  onChange={(event) => setField("mataKuliah", event.target.value)}
                  placeholder="Contoh: Akuntansi Sektor Publik"
                  autoComplete="off"
                />
              </Field>

              <PeoplePicker
                id="cf-reviewer"
                label="Nama Reviewer Keilmuan"
                options={teamNames}
                selected={reviewer}
                onChange={setReviewer}
                hint="Pilih dari tim bahan ajar ini; boleh lebih dari satu orang."
              />

              <PeoplePicker
                id="cf-editor"
                label="Nama Editor"
                options={teamNames}
                selected={editor}
                onChange={setEditor}
                hint="Pilih dari tim bahan ajar ini; boleh lebih dari satu orang."
              />

              <PeoplePicker
                id="cf-editor-tata-letak"
                label="Nama Editor Tata Letak"
                options={teamNames}
                selected={editorTataLetak}
                onChange={setEditorTataLetak}
                hint="Pilih dari tim bahan ajar ini; boleh lebih dari satu orang."
              />
            </div>
          </section>

          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-lg leading-tight font-semibold text-ink">
                Butir checklist
              </h2>
              <p className="mt-1 max-w-[74ch] text-xs leading-relaxed text-muted">
                Tandai tiap butir dengan Ada atau Tidak Ada. Klik pilihan yang sama untuk
                mengosongkan pilihan. Kolom komentar bersifat opsional.
              </p>
            </div>
            <Badge tone={progress.unchecked === 0 ? "ok" : "info"}>
              {progress.checked}/{progress.total} diperiksa
            </Badge>
          </div>

          {CHECKLIST_SECTIONS.map((section) => {
            const sp = sectionProgress(section, items)
            return (
              <section
                key={section.code}
                aria-labelledby={`cf-section-${section.code}`}
                className={cn(PANEL_CLASS, "p-5 sm:p-6")}
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="h-3.5 w-1 rounded-full bg-brass-bright" aria-hidden="true" />
                    <h3
                      id={`cf-section-${section.code}`}
                      className="text-[13px] font-semibold text-ink"
                    >
                      {section.code}. {section.title}
                    </h3>
                  </div>
                  <Badge tone={sp.checked === sp.total ? "ok" : "neutral"}>
                    {sp.checked}/{sp.total} diperiksa
                  </Badge>
                </div>

                <div className="hidden gap-4 border-b border-line pb-2 text-[11px] font-medium text-muted lg:grid lg:grid-cols-[minmax(0,1fr)_208px_250px]">
                  <span>Aspek yang diperiksa</span>
                  <span>Status</span>
                  <span>Komentar</span>
                </div>

                <ul className="flex flex-col">
                  {section.items.map((item) => {
                    const state = items[item.key] ?? {
                      status: "" as ChecklistItemStatus,
                      komentar: "",
                    }
                    const status = state.status
                    return (
                      <li
                        key={item.key}
                        className="flex flex-col gap-2.5 border-b border-line py-4 last:border-b-0 lg:grid lg:grid-cols-[minmax(0,1fr)_208px_250px] lg:items-start lg:gap-4"
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          <span
                            className="tabular mt-0.5 inline-flex h-6 min-w-8 shrink-0 items-center justify-center rounded-md bg-surface-2 px-1.5 text-[11px] font-semibold text-muted"
                            aria-hidden="true"
                          >
                            {item.key}
                          </span>
                          <span className="min-w-0 text-sm leading-relaxed text-ink">
                            {item.label}
                          </span>
                        </div>

                        <div
                          role="group"
                          aria-label={`Status ${item.key}: ${item.label}`}
                          className="inline-flex w-fit rounded-lg border border-line bg-surface p-0.5"
                        >
                          <button
                            type="button"
                            aria-pressed={status === "ada"}
                            onClick={() => toggleStatus(item.key, "ada")}
                            title={
                              status === "ada" ? "Klik untuk mengosongkan pilihan" : undefined
                            }
                            className={cn(
                              "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors",
                              status === "ada"
                                ? "bg-ok text-on-primary"
                                : "text-ink-soft hover:bg-surface-2 hover:text-ink",
                            )}
                          >
                            <Check className="size-3.5" aria-hidden="true" />
                            Ada
                          </button>
                          <button
                            type="button"
                            aria-pressed={status === "tidak"}
                            onClick={() => toggleStatus(item.key, "tidak")}
                            title={
                              status === "tidak" ? "Klik untuk mengosongkan pilihan" : undefined
                            }
                            className={cn(
                              "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors",
                              status === "tidak"
                                ? "bg-danger text-canvas"
                                : "text-ink-soft hover:bg-surface-2 hover:text-ink",
                            )}
                          >
                            <X className="size-3.5" aria-hidden="true" />
                            Tidak Ada
                          </button>
                        </div>

                        <Input
                          aria-label={`Komentar ${item.key}: ${item.label}`}
                          value={state.komentar}
                          onChange={(event) => setComment(item.key, event.target.value)}
                          placeholder="Komentar (opsional)"
                          autoComplete="off"
                          maxLength={500}
                          className="h-9 text-xs lg:h-10"
                        />
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}
        </div>

        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-xs leading-relaxed text-muted">
            {progress.checked}/{progress.total} butir sudah ditandai. Setelah disimpan, lembar
            checklist langsung dibuka dalam jendela cetak (izinkan pop-up bila browser meminta).
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
            <Button
              variant="secondary"
              onClick={handleCancel}
              disabled={busy}
              className="w-full sm:w-auto"
            >
              Batal
            </Button>
            <Button
              type="submit"
              form="checklist-form"
              loading={busy}
              className="w-full sm:w-auto"
            >
              {busy ? "Menyimpan..." : "Simpan & Cetak"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
