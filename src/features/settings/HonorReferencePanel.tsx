import * as React from "react"
import {
  CircleAlert,
  CircleCheck,
  RefreshCw,
  RotateCcw,
  Save,
} from "@/components/ui/icon"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, Input } from "@/components/ui/form-controls"
import { InlineAlert, PANEL_CLASS } from "@/components/ui/misc"
import { friendlyMessage } from "@/lib/api"
import { cn } from "@/lib/cn"
import {
  DEFAULT_HONOR_REFERENCE,
  HONOR_SIGNATORIES,
  normalizeHonorReference,
} from "@/lib/honor"
import { useToast } from "@/lib/toast"
import type { HonorReference } from "@/lib/types"
import { useHonors } from "@/store/honor-store"

type TariffKey =
  | "tarifPenulis"
  | "tarifReviewer"
  | "tarifEditor"
  | "tarifEditorTataLetak"

type PersonKey =
  | "bendaharaNama"
  | "bendaharaNip"
  | "ppkNama"
  | "ppkNip"
  | "atasanNama"
  | "atasanNip"
  | "pembuatNama"
  | "pembuatNip"

type DraftKey = TariffKey | PersonKey
type Draft = Record<DraftKey, string>

const TARIFF_FIELDS: readonly { key: TariffKey; label: string; hint: string }[] = [
  {
    key: "tarifPenulis",
    label: "Penulis",
    hint: "Tarif awal untuk peran Penulis.",
  },
  {
    key: "tarifReviewer",
    label: "Reviewer Keilmuan",
    hint: "Tarif awal untuk peran Reviewer Keilmuan.",
  },
  {
    key: "tarifEditor",
    label: "Editor",
    hint: "Tarif awal untuk peran Editor.",
  },
  {
    key: "tarifEditorTataLetak",
    label: "Editor Tata Letak",
    hint: "Tarif awal untuk peran Editor Tata Letak.",
  },
]

const TARIFF_KEYS = TARIFF_FIELDS.map((field) => field.key)

const PERSON_KEYS: readonly PersonKey[] = [
  "bendaharaNama",
  "bendaharaNip",
  "ppkNama",
  "ppkNip",
  "atasanNama",
  "atasanNip",
  "pembuatNama",
  "pembuatNip",
]

function toDraft(reference: HonorReference): Draft {
  return {
    tarifPenulis: String(reference.tarifPenulis),
    tarifReviewer: String(reference.tarifReviewer),
    tarifEditor: String(reference.tarifEditor),
    tarifEditorTataLetak: String(reference.tarifEditorTataLetak),
    bendaharaNama: reference.bendaharaNama,
    bendaharaNip: reference.bendaharaNip,
    ppkNama: reference.ppkNama,
    ppkNip: reference.ppkNip,
    atasanNama: reference.atasanNama,
    atasanNip: reference.atasanNip,
    pembuatNama: reference.pembuatNama,
    pembuatNip: reference.pembuatNip,
  }
}

/**
 * Angka rupiah bulat >= 0. Menerima pemisah ribuan titik/spasi, mis.
 * "3.500.000". Mengembalikan null bila kosong/bukan angka/terlalu besar.
 */
function parseTarif(raw: string): number | null {
  const trimmed = raw.trim()
  // Terima angka polos ("4000000") atau pemisah ribuan titik yang benar ("4.000.000").
  if (!/^\d+$/.test(trimmed) && !/^\d{1,3}(\.\d{3})+$/.test(trimmed)) return null
  const value = Number(trimmed.replace(/\./g, ""))
  if (!Number.isSafeInteger(value) || value < 0 || value > 999_999_999_999) return null
  return value
}

function signatoryPrintIntro(id: string, awalan: string): string {
  return id === "pembuat" ? "Tempat, tanggal daftar honor" : awalan
}

/**
 * Panel Pengaturan - Referensi honor: tarif awal per peran serta nama & NIP
 * empat pejabat penanda tangan. Tersimpan di sheet "Referensi" Google Sheets
 * sehingga konsisten lintas perangkat. Tarif di formulir daftar honor tetap
 * bisa diubah manual tanpa mengubah nilai referensi ini.
 */
export function HonorReferencePanel() {
  const {
    reference,
    referenceLoading,
    referenceLoaded,
    referenceSaving,
    referenceError,
    refreshReference,
    saveReference,
  } = useHonors()
  const toast = useToast()

  const serverSignature = React.useMemo(() => JSON.stringify(reference), [reference])
  const [draft, setDraft] = React.useState<Draft>(() => toDraft(reference))
  const [saveError, setSaveError] = React.useState<string | null>(null)
  const [touched, setTouched] = React.useState<Partial<Record<DraftKey, boolean>>>({})
  const [refreshing, setRefreshing] = React.useState(false)
  const lastSignature = React.useRef(serverSignature)
  const aliveRef = React.useRef(true)

  React.useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
    }
  }, [])

  // Sinkronkan draf saat referensi dari server baru dimuat / berubah.
  React.useEffect(() => {
    if (lastSignature.current === serverSignature) return
    lastSignature.current = serverSignature
    setDraft(toDraft(reference))
    setTouched({})
    setSaveError(null)
  }, [serverSignature, reference])

  const tarifErrors = React.useMemo(() => {
    const out: Partial<Record<TariffKey, string>> = {}
    for (const key of TARIFF_KEYS) {
      if (parseTarif(draft[key]) === null) {
        out[key] = "Tarif harus berupa angka bulat 0 atau lebih (tanpa Rp)."
      }
    }
    return out
  }, [draft])

  const invalid = Object.keys(tarifErrors).length > 0

  const dirty = React.useMemo(() => {
    for (const key of TARIFF_KEYS) {
      const parsed = parseTarif(draft[key])
      if (parsed === null || parsed !== reference[key]) return true
    }
    for (const key of PERSON_KEYS) {
      if (draft[key].trim() !== reference[key].trim()) return true
    }
    return false
  }, [draft, reference])

  const canSave = dirty && !invalid && !referenceSaving && !refreshing

  function updateField(key: DraftKey, value: string) {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setSaveError(null)
  }

  function handleReset() {
    if (referenceSaving) return
    setDraft(toDraft(reference))
    setTouched({})
    setSaveError(null)
  }

  function handleRestoreDefault() {
    if (referenceSaving) return
    const defaults = DEFAULT_HONOR_REFERENCE
    setDraft((prev) => ({
      ...prev,
      tarifPenulis: String(defaults.tarifPenulis),
      tarifReviewer: String(defaults.tarifReviewer),
      tarifEditor: String(defaults.tarifEditor),
      tarifEditorTataLetak: String(defaults.tarifEditorTataLetak),
    }))
    setTouched({})
    setSaveError(null)
  }

  async function handleRefresh() {
    if (refreshing || referenceSaving) return
    setRefreshing(true)
    const ok = await refreshReference()
    if (!aliveRef.current) return
    setRefreshing(false)
    if (ok) toast.success("Referensi honor dimuat ulang")
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSave) {
      // Tampilkan semua error tarif saat tombol tetap ditekan lewat Enter.
      if (invalid) {
        setTouched((prev) => ({
          ...prev,
          ...Object.fromEntries(TARIFF_KEYS.map((key) => [key, true])),
        }))
      }
      return
    }

    const next: HonorReference = {
      tarifPenulis: parseTarif(draft.tarifPenulis) ?? reference.tarifPenulis,
      tarifReviewer: parseTarif(draft.tarifReviewer) ?? reference.tarifReviewer,
      tarifEditor: parseTarif(draft.tarifEditor) ?? reference.tarifEditor,
      tarifEditorTataLetak:
        parseTarif(draft.tarifEditorTataLetak) ?? reference.tarifEditorTataLetak,
      bendaharaNama: draft.bendaharaNama.trim(),
      bendaharaNip: draft.bendaharaNip.trim(),
      ppkNama: draft.ppkNama.trim(),
      ppkNip: draft.ppkNip.trim(),
      atasanNama: draft.atasanNama.trim(),
      atasanNip: draft.atasanNip.trim(),
      pembuatNama: draft.pembuatNama.trim(),
      pembuatNip: draft.pembuatNip.trim(),
    }

    setSaveError(null)
    try {
      const saved = normalizeHonorReference(await saveReference(next))
      if (!aliveRef.current) return
      setDraft(toDraft(saved))
      setTouched({})
      toast.success(
        "Referensi honor disimpan",
        "Tarif awal per peran dan pejabat penanda tangan berlaku untuk semua daftar honor.",
      )
    } catch (err) {
      if (aliveRef.current) setSaveError(friendlyMessage(err))
    }
  }

  const showError = (key: TariffKey): string | undefined => {
    if (!tarifErrors[key]) return undefined
    return touched[key] || draft[key].trim() !== "" ? tarifErrors[key] : undefined
  }

  return (
    <section aria-labelledby="settings-referensi-honor" className={cn(PANEL_CLASS, "p-5 sm:p-6")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="settings-referensi-honor" className="text-[15px] font-semibold text-ink">
              Referensi honor
            </h2>
            {referenceLoading && !referenceLoaded ? (
              <Badge tone="neutral">Memuat...</Badge>
            ) : referenceError ? (
              <Badge tone="danger">Gagal dimuat</Badge>
            ) : (
              <Badge tone="ok">
                <CircleCheck className="size-3" aria-hidden="true" />
                Tersimpan di Google Sheets
              </Badge>
            )}
          </div>
          <p className="mt-0.5 max-w-[74ch] text-xs leading-relaxed text-muted">
            Tarif awal tiap peran dan nama/NIP pejabat penanda tangan untuk lembar Daftar honor.
            Tarif yang terisi otomatis di formulir daftar honor tetap bisa diubah manual tanpa
            mengubah referensi ini. Penulisan Golongan, potongan PPh, dan perhitungan bruto
            mengikuti ketentuan pada formulir daftar honor.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => void handleRefresh()}
          loading={refreshing}
          disabled={referenceSaving}
          className="shrink-0"
        >
          {!refreshing && <RefreshCw className="size-3.5" aria-hidden="true" />}
          Muat ulang
        </Button>
      </div>

      {referenceError && (
        <InlineAlert tone="warn" className="mt-4">
          <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">
            Gagal memuat referensi honor dari server: {referenceError} Nilai yang tampil adalah
            nilai tersimpan di perangkat/sesi ini; klik Muat ulang untuk mencoba lagi.
          </span>
        </InlineAlert>
      )}

      <form onSubmit={(event) => void handleSubmit(event)} noValidate className="mt-5">
        <div className="grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          {/* Tarif awal per peran */}
          <div className="min-w-0">
            <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">
              Tarif awal per peran
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Rupiah penuh tanpa titik. Menjadi nilai awal kolom Tarif saat peran dipilih di
              formulir daftar honor.
            </p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              {TARIFF_FIELDS.map((field) => {
                const error = showError(field.key)
                return (
                  <Field
                    key={field.key}
                    label={field.label}
                    htmlFor={`honor-ref-${field.key}`}
                    required
                    error={error}
                    hint={error ? undefined : field.hint}
                  >
                    <Input
                      id={`honor-ref-${field.key}`}
                      name={`honor-ref-${field.key}`}
                      value={draft[field.key]}
                      onChange={(event) => updateField(field.key, event.target.value)}
                      onBlur={() =>
                        setTouched((prev) => ({ ...prev, [field.key]: true }))
                      }
                      placeholder="0"
                      inputMode="numeric"
                      autoComplete="off"
                      invalid={Boolean(error)}
                      aria-describedby={
                        error
                          ? `honor-ref-${field.key}-error`
                          : `honor-ref-${field.key}-hint`
                      }
                    />
                  </Field>
                )
              })}
            </div>
          </div>

          {/* Pejabat penanda tangan */}
          <div className="min-w-0">
            <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">
              Pejabat penanda tangan
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Nama dan NIP dicetak di empat kolom tanda tangan lembar Daftar honor (boleh
              dikosongkan; lembar cetak menampilkan &ldquo;-&rdquo;).
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {HONOR_SIGNATORIES.map((def) => (
                <div
                  key={def.id}
                  role="group"
                  aria-label={def.jabatan}
                  className="rounded-xl border border-line bg-surface-2/50 p-3.5"
                >
                  <p className="text-[11px] leading-relaxed text-muted">
                    {signatoryPrintIntro(def.id, def.awalan)}
                  </p>
                  <p className="mt-0.5 text-[13px] leading-snug font-semibold text-ink">
                    {def.jabatan}
                  </p>
                  <div className="mt-3 flex flex-col gap-3">
                    <Field label="Nama" htmlFor={`honor-ref-${def.id}-nama`}>
                      <Input
                        id={`honor-ref-${def.id}-nama`}
                        name={`honor-ref-${def.id}-nama`}
                        value={draft[def.namaKey]}
                        onChange={(event) => updateField(def.namaKey, event.target.value)}
                        placeholder="Nama lengkap"
                        autoComplete="off"
                      />
                    </Field>
                    <Field label="NIP" htmlFor={`honor-ref-${def.id}-nip`}>
                      <Input
                        id={`honor-ref-${def.id}-nip`}
                        name={`honor-ref-${def.id}-nip`}
                        value={draft[def.nipKey]}
                        onChange={(event) => updateField(def.nipKey, event.target.value)}
                        placeholder="NIP"
                        autoComplete="off"
                        inputMode="numeric"
                      />
                    </Field>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {saveError && (
          <InlineAlert tone="danger" className="mt-4">
            <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words">
              Gagal menyimpan referensi honor: {saveError} Periksa koneksi lalu coba lagi.
            </span>
          </InlineAlert>
        )}

        <div className="mt-5 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p id="honor-ref-save-hint" className="max-w-[66ch] text-xs leading-relaxed text-muted">
            {invalid
              ? "Perbaiki tarif yang tidak valid sebelum menyimpan."
              : !dirty
                ? "Tarif dan pejabat sama dengan referensi tersimpan."
                : "Klik Simpan referensi untuk menerapkan perubahan ke seluruh lembar honor."}
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
            <Button
              variant="ghost"
              size="md"
              type="button"
              onClick={handleRestoreDefault}
              disabled={referenceSaving}
              title="Isi ulang tarif dengan nilai bawaan aplikasi"
              className="sm:w-auto"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Tarif bawaan
            </Button>
            <Button
              variant="secondary"
              size="md"
              type="button"
              onClick={handleReset}
              disabled={!dirty || referenceSaving}
              className="sm:w-auto"
            >
              Batalkan perubahan
            </Button>
            <Button
              type="submit"
              size="md"
              loading={referenceSaving}
              disabled={!canSave}
              aria-describedby="honor-ref-save-hint"
              className="sm:w-auto"
            >
              {!referenceSaving && <Save className="size-4" aria-hidden="true" />}
              {referenceSaving ? "Menyimpan..." : "Simpan referensi"}
            </Button>
          </div>
        </div>
      </form>
    </section>
  )
}
