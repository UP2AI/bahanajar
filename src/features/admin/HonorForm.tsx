import * as React from "react"
import {
  ArrowBack,
  CircleAlert,
  Plus,
  Trash2,
} from "@/components/ui/icon"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls"
import { PANEL_CLASS } from "@/components/ui/misc"
import { friendlyMessage } from "@/lib/api"
import { cn } from "@/lib/cn"
import { formatRupiah } from "@/lib/format"
import {
  cleanHonorRows,
  HONOR_GOLONGAN_GROUPS,
  HONOR_ROLE_OPTIONS,
  HONOR_URAIAN_DEFAULT,
  HONOR_URAIAN_MAX,
  hitungHonorRow,
  hitungHonorTotals,
  honorGolonganOptionLabel,
  honorReferenceTariff,
  isValidIsoDate,
  newHonorRow,
  pphPercentLabel,
  terbilangRupiah,
  todayIsoDate,
} from "@/lib/honor"
import { dedupeNames } from "@/lib/names"
import type {
  BahanAjar,
  HonorPayload,
  HonorReference,
  HonorRole,
  HonorRow,
} from "@/lib/types"

export interface HonorFormProps {
  mode: "create" | "edit"
  /** Nilai awal: dari bahan ajar terpilih (create) atau daftar honor yang diedit. */
  initial: HonorPayload
  sourceRecord?: BahanAjar | null
  /** Nama-nama dari tim bahan ajar terpilih (TIM_PENYUSUN). */
  teamNames: readonly string[]
  reference: HonorReference
  backLabel: string
  onCancel: () => void
  onSubmit: (payload: HonorPayload) => Promise<void>
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "").replace(/^0+(?=\d)/, "")
}

function parseDigitsToNumber(value: string): number {
  const digits = digitsOnly(value)
  if (!digits) return 0
  const parsed = Number(digits)
  if (!Number.isFinite(parsed)) return 0
  return Math.min(Math.round(parsed), 999_999_999_999)
}

const HONOR_TABLE_CLASS =
  "w-full min-w-[1344px] table-fixed border-separate border-spacing-0 text-left [&_input]:h-9 [&_input]:px-2 [&_input]:text-xs [&_select]:h-9 [&_select]:pr-8 [&_select]:pl-2 [&_select]:text-xs"
const HONOR_TH_CLASS =
  "border-b border-line bg-surface-2 px-2 py-2.5 text-[11px] leading-snug font-medium text-muted"
const HONOR_TD_CLASS = "border-line px-1.5 py-2 align-top"

function honorCellHelpId(
  id: string,
  error: string | undefined,
  hint: React.ReactNode | undefined,
): string | undefined {
  if (error) return `${id}-error`
  if (hint) return `${id}-hint`
  return undefined
}

/** Baris bantuan kecil di bawah kontrol tabel: error lebih dulu, lalu hint. */
function HonorCellHelp({
  id,
  error,
  hint,
}: {
  id: string
  error?: string
  hint?: React.ReactNode
}) {
  if (error) {
    return (
      <p
        id={`${id}-error`}
        className="mt-1 flex items-start gap-1 text-[11px] leading-snug text-danger"
      >
        <CircleAlert className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
        <span className="min-w-0 break-words">{error}</span>
      </p>
    )
  }
  if (hint) {
    return (
      <p id={`${id}-hint`} className="mt-1 text-[11px] leading-snug text-muted">
        {hint}
      </p>
    )
  }
  return null
}

/**
 * Formulir Daftar honor (halaman penuh): identitas & uraian, baris penerima
 * (nama dari tim bahan ajar, jabatan/golongan/NPWP/NIK/Jam/Tarif/Bank/No
 * Rekening bebas diisi), ringkasan perhitungan, lalu Simpan & Cetak.
 */
export function HonorForm({
  mode,
  initial,
  sourceRecord,
  teamNames,
  reference,
  backLabel,
  onCancel,
  onSubmit,
}: HonorFormProps) {
  const [judul, setJudul] = React.useState(initial.JUDUL)
  const [tanggal, setTanggal] = React.useState(() =>
    isValidIsoDate(initial.TANGGAL) ? initial.TANGGAL : todayIsoDate(),
  )
  const [uraian, setUraian] = React.useState(initial.URAIAN || HONOR_URAIAN_DEFAULT)
  const [rows, setRows] = React.useState<HonorRow[]>(() =>
    initial.ROWS.length > 0 ? cleanHonorRows(initial.ROWS) : [newHonorRow(reference)],
  )
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [submitError, setSubmitError] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)

  const teamOptions = React.useMemo(() => dedupeNames(teamNames), [teamNames])
  const totals = React.useMemo(() => hitungHonorTotals(rows), [rows])

  function clearErrors(keys: string[]) {
    setErrors((prev) => {
      let changed = false
      const next = { ...prev }
      for (const key of keys) {
        if (key in next) {
          delete next[key]
          changed = true
        }
      }
      return changed ? next : prev
    })
  }

  function updateRow(id: string, patch: Partial<HonorRow>, clearKeys: string[] = []) {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)))
    if (clearKeys.length > 0) clearErrors(clearKeys)
  }

  function changeRole(row: HonorRow, role: HonorRole) {
    // Tarif awal mengikuti peran dari referensi; tetap bisa diubah manual setelahnya.
    updateRow(
      row.id,
      { peran: role, tarif: honorReferenceTariff(reference, role) },
      [`row-${row.id}-tarif`],
    )
  }

  function addRow() {
    const index = rows.length
    setRows((prev) => [...prev, newHonorRow(reference)])
    clearErrors(["rows"])
    window.setTimeout(() => document.getElementById(`hf-row-${index}-nama`)?.focus(), 0)
  }

  function removeRow(row: HonorRow) {
    setRows((prev) => prev.filter((item) => item.id !== row.id))
    clearErrors([
      `row-${row.id}-nama`,
      `row-${row.id}-golongan`,
      `row-${row.id}-tarif`,
    ])
    if (rows.length > 1) clearErrors(["rows"])
    // Pindahkan fokus ke tombol tambah agar fokus tidak hilang dari halaman.
    window.setTimeout(() => document.getElementById("hf-add-row")?.focus(), 0)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return

    const nextErrors: Record<string, string> = {}
    if (!judul.trim()) nextErrors.judul = "Judul daftar honor wajib diisi."
    if (!tanggal.trim() || !isValidIsoDate(tanggal)) {
      nextErrors.tanggal = "Tanggal wajib diisi dengan tanggal yang valid."
    }
    if (!uraian.trim()) nextErrors.uraian = "Uraian daftar honor wajib diisi."
    if (rows.length === 0) nextErrors.rows = "Tambahkan minimal satu penerima honor."

    rows.forEach((row) => {
      if (!row.nama.trim()) nextErrors[`row-${row.id}-nama`] = "Pilih nama penerima."
      if (!row.golongan.trim()) nextErrors[`row-${row.id}-golongan`] = "Pilih golongan."
      if (!Number.isFinite(row.tarif) || row.tarif <= 0) {
        nextErrors[`row-${row.id}-tarif`] = "Tarif harus lebih dari 0."
      }
    })

    setErrors(nextErrors)
    const firstInvalid = Object.keys(nextErrors).length > 0
    if (firstInvalid) {
      const focusOrder: { key: string; id: string }[] = [
        { key: "judul", id: "hf-judul" },
        { key: "tanggal", id: "hf-tanggal" },
        { key: "uraian", id: "hf-uraian" },
        ...rows.flatMap((row, index) => [
          { key: `row-${row.id}-nama`, id: `hf-row-${index}-nama` },
          { key: `row-${row.id}-golongan`, id: `hf-row-${index}-golongan` },
          { key: `row-${row.id}-tarif`, id: `hf-row-${index}-tarif` },
        ]),
        { key: "rows", id: "hf-add-row" },
      ]
      const target = focusOrder.find((item) => nextErrors[item.key])
      if (target) {
        window.setTimeout(() => {
          const el = document.getElementById(target.id)
          el?.scrollIntoView({ block: "center", behavior: "smooth" })
          el?.focus({ preventScroll: true })
        }, 0)
      }
      return
    }

    const payload: HonorPayload = {
      ID_BAHAN_AJAR: initial.ID_BAHAN_AJAR,
      JUDUL: judul.trim(),
      TANGGAL: tanggal.trim(),
      URAIAN: uraian.trim(),
      ROWS: cleanHonorRows(rows),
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

  const title = judul.trim() || initial.JUDUL.trim()

  return (
    <div className="animate-rise mx-auto w-full max-w-[1400px]">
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
        <p className="text-xs font-medium text-muted">Administrasi · Daftar honor</p>
        <h1 className="font-display mt-1 text-[1.85rem] leading-[1.15] font-semibold tracking-[-0.01em] text-ink sm:text-[2.1rem]">
          {mode === "create" ? "Buat daftar honor" : "Edit daftar honor"}
        </h1>
        <p className="mt-2 max-w-[76ch] text-pretty text-sm leading-relaxed text-muted">
          Nama penerima dipilih dari tim penyusun bahan ajar yang dipilih. Jabatan, golongan,
          NPWP/NIK, jam, tarif, bank, dan nomor rekening diisi bebas. Jumlah Bruto sama dengan
          nilai Tarif; Jumlah Dibayarkan = Jumlah Bruto - Pot PPh sesuai golongan.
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

      <form id="honor-form" onSubmit={handleSubmit} noValidate>
        <div className="flex flex-col gap-5">
          <section aria-labelledby="hf-section-identitas" className={cn(PANEL_CLASS, "p-5 sm:p-6")}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="h-3.5 w-1 rounded-full bg-brass-bright" aria-hidden="true" />
                <h2 id="hf-section-identitas" className="text-[13px] font-semibold text-ink">
                  Identitas daftar honor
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
              {!sourceRecord && initial.ID_BAHAN_AJAR && (
                <Badge tone="warn">Data bahan ajar tidak ditemukan</Badge>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Judul daftar honor"
                htmlFor="hf-judul"
                required
                error={errors.judul}
                hint="Terisi otomatis dari judul bahan ajar; bisa disesuaikan."
                className="sm:col-span-2"
              >
                <Input
                  id="hf-judul"
                  value={judul}
                  onChange={(event) => {
                    setJudul(event.target.value)
                    clearErrors(["judul"])
                  }}
                  placeholder="Judul bahan ajar"
                  autoComplete="off"
                  invalid={Boolean(errors.judul)}
                  aria-describedby={errors.judul ? "hf-judul-error" : "hf-judul-hint"}
                />
              </Field>

              <Field
                label="Tanggal daftar"
                htmlFor="hf-tanggal"
                required
                error={errors.tanggal}
                hint="Boleh tanggal mundur (back date). Tanggal ini juga tercetak pada lembar honor."
              >
                <Input
                  id="hf-tanggal"
                  type="date"
                  value={tanggal}
                  onChange={(event) => {
                    setTanggal(event.target.value)
                    clearErrors(["tanggal"])
                  }}
                  invalid={Boolean(errors.tanggal)}
                  aria-describedby={errors.tanggal ? "hf-tanggal-error" : "hf-tanggal-hint"}
                  className="max-w-xs"
                />
              </Field>

              <div className="hidden sm:block" aria-hidden="true" />

              <Field
                label="Uraian (setelah label Daftar:)"
                htmlFor="hf-uraian"
                required
                error={errors.uraian}
                hint={`Tampil setelah label "Daftar:" pada lembar cetak. Maksimal ${HONOR_URAIAN_MAX} karakter.`}
                className="sm:col-span-2"
              >
                <Textarea
                  id="hf-uraian"
                  value={uraian}
                  onChange={(event) => {
                    setUraian(event.target.value)
                    clearErrors(["uraian"])
                  }}
                  rows={3}
                  maxLength={HONOR_URAIAN_MAX}
                  placeholder={HONOR_URAIAN_DEFAULT}
                  autoComplete="off"
                  invalid={Boolean(errors.uraian)}
                  aria-describedby={errors.uraian ? "hf-uraian-error" : "hf-uraian-hint"}
                />
              </Field>
            </div>
          </section>

          <section aria-labelledby="hf-section-penerima" className={cn(PANEL_CLASS, "p-5 sm:p-6")}>
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="h-3.5 w-1 rounded-full bg-brass-bright" aria-hidden="true" />
                  <h2 id="hf-section-penerima" className="text-[13px] font-semibold text-ink">
                    Penerima honor
                  </h2>
                  <Badge tone="neutral">{rows.length} penerima</Badge>
                </div>
                <p className="mt-1.5 max-w-[78ch] text-xs leading-relaxed text-muted">
                  Nama hanya dipilih dari tim penyusun bahan ajar ini (kolom Tim Penyusun). Tarif
                  awal mengikuti peran dari referensi Pengaturan dan boleh diubah tanpa mengubah
                  referensi. Jam hanya dicetak sebagai informasi; Jumlah Bruto = nilai Tarif.
                </p>
                {rows.length > 0 && (
                  <p className="mt-1 text-[11px] text-muted min-[1720px]:hidden">
                    Geser tabel ke samping untuk mengisi kolom lainnya.
                  </p>
                )}
              </div>
              <Button
                id="hf-add-row"
                variant="secondary"
                size="sm"
                onClick={addRow}
                disabled={busy}
                className="shrink-0"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Tambah penerima
              </Button>
            </div>

            {errors.rows && (
              <p
                id="hf-rows-error"
                className="mb-3 flex items-start gap-1.5 text-xs leading-relaxed text-danger"
              >
                <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.rows}</span>
              </p>
            )}

            {rows.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line-strong bg-surface-2/40 px-4 py-8 text-center">
                <p className="text-sm font-semibold text-ink">Belum ada penerima honor</p>
                <p className="mx-auto mt-1 max-w-[48ch] text-xs leading-relaxed text-muted">
                  Klik &ldquo;Tambah penerima&rdquo; untuk menambahkan baris penerima honor.
                </p>
              </div>
            ) : (
              <div className="thin-scroll -mx-5 -mb-5 overflow-x-auto rounded-b-2xl border-t border-line bg-surface sm:-mx-6 sm:-mb-6">
                <table aria-label="Tabel penerima honor" className={HONOR_TABLE_CLASS}>
                  <colgroup>
                    <col style={{ width: 32 }} />
                    <col style={{ width: 156 }} />
                    <col style={{ width: 160 }} />
                    <col style={{ width: 126 }} />
                    <col style={{ width: 216 }} />
                    <col style={{ width: 156 }} />
                    <col style={{ width: 54 }} />
                    <col style={{ width: 156 }} />
                    <col style={{ width: 104 }} />
                    <col style={{ width: 136 }} />
                    <col style={{ width: 48 }} />
                  </colgroup>
                  <thead>
                    <tr>
                      <th scope="col" title="Nomor urut" className={cn(HONOR_TH_CLASS, "text-center")}>
                        No
                      </th>
                      <th scope="col" className={HONOR_TH_CLASS}>
                        Nama <span className="text-danger" aria-hidden="true">*</span>
                      </th>
                      <th
                        scope="col"
                        title="Menentukan tarif awal dari referensi Pengaturan."
                        className={HONOR_TH_CLASS}
                      >
                        Peran
                      </th>
                      <th scope="col" className={HONOR_TH_CLASS}>
                        Jabatan
                      </th>
                      <th
                        scope="col"
                        title="Menentukan besaran Pot PPh."
                        className={HONOR_TH_CLASS}
                      >
                        Golongan <span className="text-danger" aria-hidden="true">*</span>
                      </th>
                      <th scope="col" className={HONOR_TH_CLASS}>
                        NPWP / NIK
                      </th>
                      <th
                        scope="col"
                        title="Teks bebas; dicetak di kolom Jam (contoh: -)."
                        className={cn(HONOR_TH_CLASS, "text-center")}
                      >
                        Jam
                      </th>
                      <th
                        scope="col"
                        title="Rupiah tanpa titik; boleh diubah tanpa mengubah referensi."
                        className={HONOR_TH_CLASS}
                      >
                        Tarif <span className="text-danger" aria-hidden="true">*</span>
                      </th>
                      <th scope="col" className={HONOR_TH_CLASS}>
                        Bank
                      </th>
                      <th scope="col" className={HONOR_TH_CLASS}>
                        No Rekening
                      </th>
                      <th
                        scope="col"
                        className={cn(HONOR_TH_CLASS, "sticky right-0 z-[2] border-l text-center")}
                      >
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, index) => {
                      const calc = hitungHonorRow(row)
                      const nameOptions = dedupeNames([...teamOptions, row.nama])
                      const n = index + 1
                      const isLastRow = index === rows.length - 1
                      const cell = cn(HONOR_TD_CLASS, !isLastRow && "border-b")
                      const stickyCell = cn(
                        cell,
                        "sticky right-0 z-[1] border-l bg-surface shadow-[-8px_0_10px_-10px_rgba(0,0,0,0.35)]",
                      )

                      const namaId = `hf-row-${index}-nama`
                      const peranId = `hf-row-${index}-peran`
                      const jabatanId = `hf-row-${index}-jabatan`
                      const golonganId = `hf-row-${index}-golongan`
                      const npwpId = `hf-row-${index}-npwp`
                      const jamId = `hf-row-${index}-jam`
                      const tarifId = `hf-row-${index}-tarif`
                      const bankId = `hf-row-${index}-bank`
                      const rekeningId = `hf-row-${index}-rekening`

                      const namaError = errors[`row-${row.id}-nama`]
                      const golonganError = errors[`row-${row.id}-golongan`]
                      const tarifError = errors[`row-${row.id}-tarif`]

                      const namaHint =
                        nameOptions.length === 0
                          ? "Tim penyusun bahan ajar ini belum berisi nama."
                          : undefined
                      const peranHint = `Tarif ref. ${formatRupiah(
                        honorReferenceTariff(reference, row.peran),
                      )}`
                      const golonganHint = row.golongan
                        ? `Pot PPh ${pphPercentLabel(calc.pphRate)} ${formatRupiah(calc.pph)}`
                        : "Menentukan Pot PPh."
                      const tarifHint =
                        row.tarif > 0
                          ? `Dibayarkan ${formatRupiah(calc.dibayar)}`
                          : "Rupiah, tanpa titik."

                      return (
                        <tr key={row.id} data-penerima={n}>
                          <td className={cn(cell, "text-center")}>
                            <span className="tabular flex h-9 items-center justify-center text-xs font-medium text-muted">
                              {n}
                            </span>
                          </td>
                          <td className={cell}>
                            <Select
                              id={namaId}
                              value={row.nama}
                              onChange={(event) =>
                                updateRow(row.id, { nama: event.target.value }, [
                                  `row-${row.id}-nama`,
                                ])
                              }
                              invalid={Boolean(namaError)}
                              aria-label={`Nama penerima ${n}`}
                              aria-required="true"
                              aria-describedby={honorCellHelpId(namaId, namaError, namaHint)}
                            >
                              <option value="">Pilih nama</option>
                              {nameOptions.map((name) => (
                                <option key={name} value={name}>
                                  {name}
                                </option>
                              ))}
                            </Select>
                            <HonorCellHelp id={namaId} error={namaError} hint={namaHint} />
                          </td>
                          <td className={cell}>
                            <Select
                              id={peranId}
                              value={row.peran}
                              onChange={(event) =>
                                changeRole(row, event.target.value as HonorRole)
                              }
                              aria-label={`Peran penerima ${n}`}
                              aria-describedby={honorCellHelpId(peranId, undefined, peranHint)}
                            >
                              {HONOR_ROLE_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </Select>
                            <HonorCellHelp id={peranId} hint={peranHint} />
                          </td>
                          <td className={cell}>
                            <Input
                              id={jabatanId}
                              value={row.jabatan}
                              onChange={(event) =>
                                updateRow(row.id, { jabatan: event.target.value })
                              }
                              placeholder="Contoh: Analis"
                              autoComplete="off"
                              aria-label={`Jabatan penerima ${n}`}
                            />
                          </td>
                          <td className={cell}>
                            <Select
                              id={golonganId}
                              value={row.golongan}
                              onChange={(event) =>
                                updateRow(row.id, { golongan: event.target.value }, [
                                  `row-${row.id}-golongan`,
                                ])
                              }
                              invalid={Boolean(golonganError)}
                              aria-label={`Golongan penerima ${n}`}
                              aria-required="true"
                              aria-describedby={honorCellHelpId(
                                golonganId,
                                golonganError,
                                golonganHint,
                              )}
                            >
                              <option value="">Pilih golongan</option>
                              {HONOR_GOLONGAN_GROUPS.map((group) => (
                                <optgroup key={group.id} label={group.label}>
                                  {group.options.map((option) => (
                                    <option key={option.value} value={option.value}>
                                      {honorGolonganOptionLabel(option)}
                                    </option>
                                  ))}
                                </optgroup>
                              ))}
                            </Select>
                            <HonorCellHelp
                              id={golonganId}
                              error={golonganError}
                              hint={golonganHint}
                            />
                          </td>
                          <td className={cell}>
                            <Input
                              id={npwpId}
                              value={row.npwpNik}
                              onChange={(event) =>
                                updateRow(row.id, { npwpNik: event.target.value })
                              }
                              placeholder="NPWP atau NIK"
                              autoComplete="off"
                              inputMode="numeric"
                              aria-label={`NPWP/NIK penerima ${n}`}
                            />
                          </td>
                          <td className={cell}>
                            <Input
                              id={jamId}
                              value={row.jam}
                              onChange={(event) => updateRow(row.id, { jam: event.target.value })}
                              placeholder="-"
                              autoComplete="off"
                              aria-label={`Jam penerima ${n}`}
                              className="text-center"
                            />
                          </td>
                          <td className={cell}>
                            <Input
                              id={tarifId}
                              value={row.tarif > 0 ? String(row.tarif) : ""}
                              onChange={(event) =>
                                updateRow(
                                  row.id,
                                  { tarif: parseDigitsToNumber(event.target.value) },
                                  [`row-${row.id}-tarif`],
                                )
                              }
                              placeholder="0"
                              autoComplete="off"
                              inputMode="numeric"
                              invalid={Boolean(tarifError)}
                              aria-label={`Tarif penerima ${n}`}
                              aria-required="true"
                              aria-describedby={honorCellHelpId(tarifId, tarifError, tarifHint)}
                            />
                            <HonorCellHelp id={tarifId} error={tarifError} hint={tarifHint} />
                          </td>
                          <td className={cell}>
                            <Input
                              id={bankId}
                              value={row.bank}
                              onChange={(event) => updateRow(row.id, { bank: event.target.value })}
                              placeholder="Contoh: BSI"
                              autoComplete="off"
                              aria-label={`Bank penerima ${n}`}
                            />
                          </td>
                          <td className={cell}>
                            <Input
                              id={rekeningId}
                              value={row.noRekening}
                              onChange={(event) =>
                                updateRow(row.id, { noRekening: event.target.value })
                              }
                              placeholder="Nomor rekening"
                              autoComplete="off"
                              inputMode="numeric"
                              aria-label={`No Rekening penerima ${n}`}
                            />
                          </td>
                          <td className={stickyCell}>
                            <button
                              type="button"
                              onClick={() => removeRow(row)}
                              disabled={busy}
                              aria-label={`Hapus penerima ${n}`}
                              title="Hapus baris"
                              className="inline-flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-danger-soft hover:text-danger disabled:pointer-events-none disabled:opacity-50"
                            >
                              <Trash2 className="size-4" aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section aria-labelledby="hf-section-ringkasan" className={cn(PANEL_CLASS, "p-5 sm:p-6")}>
            <div className="mb-3 flex items-center gap-2">
              <span className="h-3.5 w-1 rounded-full bg-brass-bright" aria-hidden="true" />
              <h2 id="hf-section-ringkasan" className="text-[13px] font-semibold text-ink">
                Ringkasan perhitungan
              </h2>
            </div>
            <div
              role="group"
              aria-label="Ringkasan perhitungan honor"
              className="grid grid-cols-2 gap-2.5 lg:grid-cols-4"
            >
              <div className="rounded-xl border border-line bg-surface-2/60 px-3.5 py-3">
                <p className="text-[11px] font-medium text-muted">Jumlah penerima</p>
                <p className="tabular mt-1 text-lg leading-none font-semibold text-ink">
                  {totals.penerima}
                </p>
              </div>
              <div className="rounded-xl border border-line bg-surface-2/60 px-3.5 py-3">
                <p className="text-[11px] font-medium text-muted">Jumlah Bruto</p>
                <p className="tabular mt-1 text-[15px] leading-tight font-semibold text-ink">
                  {formatRupiah(totals.bruto)}
                </p>
              </div>
              <div className="rounded-xl border border-line bg-surface-2/60 px-3.5 py-3">
                <p className="text-[11px] font-medium text-muted">Pot PPh</p>
                <p className="tabular mt-1 text-[15px] leading-tight font-semibold text-ink">
                  {formatRupiah(totals.pph)}
                </p>
              </div>
              <div className="rounded-xl border border-primary/25 bg-primary-soft px-3.5 py-3">
                <p className="text-[11px] font-medium text-primary">Jumlah Dibayarkan</p>
                <p className="tabular mt-1 text-[15px] leading-tight font-semibold text-primary">
                  {formatRupiah(totals.dibayar)}
                </p>
              </div>
            </div>
            <div className="mt-3 rounded-xl border border-line bg-surface-2/40 px-4 py-3">
              <p className="text-[11px] font-medium text-muted">Terbilang</p>
              <p className="mt-0.5 text-sm font-semibold break-words text-ink">
                {terbilangRupiah(totals.dibayar)}
              </p>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              Tarif yang dipakai dihitung ulang otomatis saat disimpan: Jumlah Bruto = nilai
              Tarif, Pot PPh = Golongan II 0%, Golongan III 5%, Golongan IV 15%, Non
              PNS/Swasta/Umum 5%; Jumlah Dibayarkan = Jumlah Bruto - Pot PPh.
            </p>
          </section>
        </div>

        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="max-w-[62ch] text-xs leading-relaxed text-muted">
            {title ? (
              <>
                Daftar honor untuk <span className="font-medium text-ink">{title}</span>.
              </>
            ) : (
              "Daftar honor belum berjudul."
            )}{" "}
            Setelah disimpan, lembar Daftar honor langsung dibuka dalam jendela cetak (izinkan
            pop-up bila browser meminta).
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
              form="honor-form"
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
