import * as React from "react"
import {
  CircleAlert,
  CircleCheck,
  Download,
  EditNote,
  FileText,
  LibraryBig,
  LoaderCircle,
  TableChart,
  Upload,
  UploadFile,
} from "@/components/ui/icon"
import { Badge, type BadgeTone } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { InlineAlert, PageHeader, PANEL_CLASS, ProgressBar } from "@/components/ui/misc"
import { RecordForm } from "@/features/records/RecordForm"
import { friendlyMessage } from "@/lib/api"
import { cn } from "@/lib/cn"
import {
  formatBytes,
  IMPORT_TEMPLATE_FILENAME,
  MAX_IMPORT_FILE_BYTES,
  MAX_IMPORT_ROW_COUNT,
} from "@/lib/excel-schema"
import type { ImportParseResult, ImportRow } from "@/lib/excel-import"
import { formatPercent, formatRupiah } from "@/lib/format"
import { useToast } from "@/lib/toast"
import type { BahanAjarPayload } from "@/lib/types"
import { useRecords } from "@/store/records-store"

export type AddTab = "manual" | "import"

type ImportPhase = "idle" | "parsing" | "preview" | "importing" | "done"

type ReportStatus = "created" | "failed" | "skipped"

interface ReportRow {
  rowNumber: number
  judul: string
  status: ReportStatus
  message?: string
}

const TABS: { id: AddTab; label: string; icon: typeof EditNote }[] = [
  { id: "manual", label: "Isi manual", icon: EditNote },
  { id: "import", label: "Impor Excel", icon: TableChart },
]

const REPORT_BADGE: Record<ReportStatus, { tone: BadgeTone; label: string }> = {
  created: { tone: "ok", label: "Berhasil" },
  failed: { tone: "danger", label: "Gagal" },
  skipped: { tone: "neutral", label: "Dilewati" },
}

interface AddViewProps {
  tab: AddTab
  onTabChange: (tab: AddTab) => void
  /** Kembali ke daftar Bahan Ajar (dipakai tombol Batal di form manual dan setelah impor). */
  onExit: () => void
  onCreate: (payload: BahanAjarPayload) => Promise<void>
}

function SummaryCard({
  label,
  value,
  toneClass,
  labelClass,
}: {
  label: string
  value: number
  toneClass: string
  labelClass?: string
}) {
  return (
    <div className={cn("rounded-xl border border-line px-3 py-2.5", toneClass)}>
      <p className={cn("text-[11px] font-medium text-muted", labelClass)}>{label}</p>
      <p className="tabular mt-0.5 text-lg leading-tight font-semibold text-ink">
        {value.toLocaleString("id-ID")}
      </p>
    </div>
  )
}

function PreviewTable({ rows }: { rows: ImportRow[] }) {
  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-line">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-line bg-surface-2/70 text-xs text-muted">
              <th scope="col" className="w-14 px-3 py-2.5 font-medium">
                Baris
              </th>
              <th scope="col" className="min-w-[220px] px-3 py-2.5 font-medium">
                Judul
              </th>
              <th scope="col" className="px-3 py-2.5 font-medium">
                Jenis
              </th>
              <th scope="col" className="px-3 py-2.5 font-medium">
                Prodi
              </th>
              <th scope="col" className="px-3 py-2.5 font-medium">
                Progress
              </th>
              <th scope="col" className="px-3 py-2.5 font-medium">
                ND
              </th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">
                Sim.
              </th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">
                Honor
              </th>
              <th scope="col" className="px-3 py-2.5 font-medium">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => {
              const valid = row.payload !== null
              return (
                <React.Fragment key={row.rowNumber}>
                  <tr className="align-top">
                    <td className="tabular px-3 py-3 text-xs font-medium text-muted">
                      {row.rowNumber}
                    </td>
                    <td className="px-3 py-3">
                      <p className="line-clamp-2 leading-snug font-semibold text-ink" title={row.judul}>
                        {row.judul || <span className="text-muted">(kosong)</span>}
                      </p>
                      {(row.terbit || row.skCount > 0) && (
                        <p className="mt-1 text-[11px] leading-relaxed text-muted">
                          {[
                            row.terbit ? `Terbit: ${row.terbit}` : "",
                            row.skCount > 0 ? `${row.skCount} berkas SK` : "",
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3 text-xs text-ink-soft">{row.jenis || "-"}</td>
                    <td className="px-3 py-3 text-xs text-ink-soft">{row.prodi || "-"}</td>
                    <td className="px-3 py-3 text-xs text-ink-soft">{row.progress || "-"}</td>
                    <td className="px-3 py-3 text-xs text-ink-soft">{row.nd || "-"}</td>
                    <td className="tabular px-3 py-3 text-right text-xs whitespace-nowrap text-ink">
                      {formatPercent(row.similarity)}
                      {row.similarityAuto && (
                        <span className="mt-0.5 block text-[11px] font-normal text-muted">
                          otomatis
                        </span>
                      )}
                    </td>
                    <td className="tabular px-3 py-3 text-right text-xs whitespace-nowrap text-ink">
                      {formatRupiah(row.honor)}
                    </td>
                    <td className="px-3 py-3">
                      <Badge tone={valid ? "ok" : "danger"}>
                        {valid ? "Siap diimpor" : "Tidak valid"}
                      </Badge>
                    </td>
                  </tr>
                  {row.errors.length > 0 && (
                    <tr className="bg-danger-soft">
                      <td aria-hidden="true" />
                      <td colSpan={8} className="px-3 pt-0 pb-3">
                        <ul className="flex flex-col gap-1 text-xs leading-relaxed text-danger">
                          {row.errors.map((message, index) => (
                            <li key={index} className="flex items-start gap-1.5">
                              <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                              <span className="min-w-0 break-words">{message}</span>
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function AddView({ tab, onTabChange, onExit, onCreate }: AddViewProps) {
  const { records, create } = useRecords()
  const toast = useToast()

  const aliveRef = React.useRef(true)
  const recordsRef = React.useRef(records)
  const parseSeqRef = React.useRef(0)
  const inputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
    }
  }, [])

  React.useEffect(() => {
    recordsRef.current = records
  }, [records])

  const [phase, setPhase] = React.useState<ImportPhase>("idle")
  const [fileName, setFileName] = React.useState("")
  const [fileSize, setFileSize] = React.useState(0)
  const [sheetName, setSheetName] = React.useState<string | null>(null)
  const [rows, setRows] = React.useState<ImportRow[]>([])
  const [fatalError, setFatalError] = React.useState<string | null>(null)
  const [progress, setProgress] = React.useState({ done: 0, total: 0 })
  const [report, setReport] = React.useState<ReportRow[]>([])
  const [dragActive, setDragActive] = React.useState(false)
  const [downloading, setDownloading] = React.useState(false)

  const importLocked = phase === "importing" || phase === "parsing"
  const validCount = React.useMemo(
    () => rows.filter((row) => row.payload !== null).length,
    [rows],
  )
  const invalidCount = rows.length - validCount
  const progressPercent =
    progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0

  // Cegah tab ditutup tanpa sengaja saat impor sedang berjalan.
  React.useEffect(() => {
    if (phase !== "importing") return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [phase])

  const resetImport = React.useCallback(() => {
    parseSeqRef.current += 1
    setPhase("idle")
    setFileName("")
    setFileSize(0)
    setSheetName(null)
    setRows([])
    setFatalError(null)
    setProgress({ done: 0, total: 0 })
    setReport([])
    setDragActive(false)
  }, [])

  const handleFile = React.useCallback(
    async (file: File | null) => {
      if (!file || phase === "importing" || phase === "parsing") return
      parseSeqRef.current += 1
      const seq = parseSeqRef.current
      setPhase("parsing")
      setFileName(file.name)
      setFileSize(file.size)
      setSheetName(null)
      setRows([])
      setReport([])
      setFatalError(null)
      setProgress({ done: 0, total: 0 })
      setDragActive(false)

      let result: ImportParseResult
      try {
        // Pustaka Excel dimuat terpisah agar tidak memperberat muatan awal aplikasi.
        const { parseImportFile } = await import("@/lib/excel-import")
        result = await parseImportFile(file, recordsRef.current)
      } catch (err) {
        result = { rows: [], fatalError: friendlyMessage(err), sheetName: null }
      }
      if (!aliveRef.current || seq !== parseSeqRef.current) return

      if (result.fatalError) {
        setPhase("idle")
        setFatalError(result.fatalError)
        setRows([])
        setSheetName(null)
        return
      }
      setRows(result.rows)
      setSheetName(result.sheetName)
      setPhase("preview")
    },
    [phase],
  )

  function openPicker() {
    if (importLocked) return
    inputRef.current?.click()
  }

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null
    // Kosongkan value agar file yang sama bisa dipilih ulang setelah diperbaiki.
    event.target.value = ""
    void handleFile(file)
  }

  function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
    if (importLocked) return
    event.preventDefault()
    setDragActive(true)
  }

  function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
    if (importLocked) return
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return
    setDragActive(false)
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    if (importLocked) return
    event.preventDefault()
    setDragActive(false)
    const file = event.dataTransfer.files?.[0] ?? null
    if (file) {
      void handleFile(file)
      return
    }
    setPhase("idle")
    setFatalError(
      'Tidak ada file yang terdeteksi saat dilepaskan. Pilih file Excel ".xlsx" lewat tombol di bawah.',
    )
  }

  async function handleDownloadTemplate() {
    if (downloading) return
    setDownloading(true)
    try {
      const { downloadImportTemplate } = await import("@/lib/excel-template")
      await downloadImportTemplate()
      toast.success(
        "Template diunduh",
        `File ${IMPORT_TEMPLATE_FILENAME} siap diisi lalu diunggah di tab Impor Excel.`,
      )
    } catch (err) {
      toast.error("Gagal mengunduh template", friendlyMessage(err))
    } finally {
      if (aliveRef.current) setDownloading(false)
    }
  }

  async function handleImport() {
    if (phase !== "preview") return
    const valid = rows.filter(
      (row): row is ImportRow & { payload: BahanAjarPayload } => row.payload !== null,
    )
    if (valid.length === 0) return

    const total = valid.length
    const currentRows = rows
    setPhase("importing")
    setProgress({ done: 0, total })
    setReport([])
    setFatalError(null)

    const collected: ReportRow[] = currentRows
      .filter((row) => row.payload === null)
      .map((row) => ({
        rowNumber: row.rowNumber,
        judul: row.judul || "(tanpa judul)",
        status: "skipped",
        message: "Baris tidak valid sehingga dilewati. Perbaiki di file lalu impor ulang.",
      }))

    let done = 0
    let created = 0
    let failed = 0
    for (const row of valid) {
      try {
        await create(row.payload)
        created += 1
        collected.push({
          rowNumber: row.rowNumber,
          judul: row.judul,
          status: "created",
          message: "Tersimpan di database utama.",
        })
      } catch (err) {
        failed += 1
        collected.push({
          rowNumber: row.rowNumber,
          judul: row.judul || "(tanpa judul)",
          status: "failed",
          message: friendlyMessage(err),
        })
      }
      done += 1
      if (aliveRef.current) setProgress({ done, total })
    }

    collected.sort((a, b) => a.rowNumber - b.rowNumber)
    if (aliveRef.current) {
      setReport(collected)
      setPhase("done")
    }

    const skipped = currentRows.length - total
    const parts = [`${created} berhasil ditambahkan`]
    if (failed > 0) parts.push(`${failed} gagal`)
    if (skipped > 0) parts.push(`${skipped} baris tidak valid dilewati`)
    const summary = `${parts.join(", ")}.`
    if (failed === 0 && created > 0) {
      toast.success("Impor selesai", summary)
    } else if (created === 0) {
      toast.error("Impor gagal", `Tidak ada bahan ajar yang diimpor. ${summary}`)
    } else {
      toast.info("Impor selesai sebagian", summary)
    }
  }

  function handleTabKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
    if (importLocked) return
    event.preventDefault()
    const next: AddTab = tab === "manual" ? "import" : "manual"
    onTabChange(next)
    window.setTimeout(() => document.getElementById(`add-tab-${next}`)?.focus(), 0)
  }

  const createdCount = report.filter((item) => item.status === "created").length
  const failedCount = report.filter((item) => item.status === "failed").length
  const skippedCount = report.filter((item) => item.status === "skipped").length
  const showDropzone = phase === "idle" || phase === "parsing"

  return (
    <div className="animate-rise mx-auto w-full max-w-5xl">
      <PageHeader
        title="Tambah Bahan Ajar"
        description="Tambahkan satu bahan ajar lewat formulir, atau impor banyak data sekaligus dari file Excel."
      />

      <div
        role="tablist"
        aria-label="Cara menambah bahan ajar"
        onKeyDown={handleTabKeyDown}
        className="mb-5 inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-line bg-surface p-1 shadow-card"
      >
        {TABS.map((item) => {
          const selected = tab === item.id
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`add-tab-${item.id}`}
              aria-selected={selected}
              aria-controls={`add-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              disabled={importLocked}
              onClick={() => onTabChange(item.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                selected
                  ? "bg-primary text-on-primary"
                  : "text-ink-soft hover:bg-surface-2 hover:text-ink",
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              {item.label}
            </button>
          )
        })}
      </div>

      <div
        role="tabpanel"
        id="add-panel-manual"
        aria-labelledby="add-tab-manual"
        hidden={tab !== "manual"}
      >
        <RecordForm
          mode="create"
          records={records}
          onCancel={onExit}
          onSubmit={onCreate}
          showHeader={false}
        />
      </div>

      <div
        role="tabpanel"
        id="add-panel-import"
        aria-labelledby="add-tab-import"
        hidden={tab !== "import"}
      >
        <section
          className={cn(
            PANEL_CLASS,
            "mb-5 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6",
          )}
          aria-labelledby="import-template-title"
        >
          <div className="flex min-w-0 items-start gap-3">
            <span
              className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary"
              aria-hidden="true"
            >
              <FileText className="size-5" />
            </span>
            <div className="min-w-0">
              <h2 id="import-template-title" className="text-sm font-semibold text-ink">
                Template Excel
              </h2>
              <p className="mt-1 max-w-[64ch] text-[13px] leading-relaxed text-muted">
                Gunakan template agar nama kolom sesuai. Sheet "Bahan Ajar" untuk data, sheet
                "Petunjuk" berisi cara pengisian dan daftar pilihan yang valid. Similarity yang
                dikosongkan dihitung otomatis dari judul (dibandingkan dengan{" "}
                {records.length.toLocaleString("id-ID")} data yang ada dan baris valid sebelumnya).
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            onClick={() => void handleDownloadTemplate()}
            loading={downloading}
            disabled={phase === "importing"}
            className="w-full sm:w-auto"
          >
            <Download className="size-4" aria-hidden="true" />
            Unduh template
          </Button>
        </section>

        <section className={cn(PANEL_CLASS, "overflow-hidden")} aria-labelledby="import-upload-title">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3.5 sm:px-5">
            <div className="flex items-center gap-2">
              <UploadFile className="size-4.5 text-muted" aria-hidden="true" />
              <h2 id="import-upload-title" className="text-sm font-semibold text-ink">
                Unggah file Excel
              </h2>
            </div>
            {fileName && (
              <span className="tabular rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-muted">
                {formatBytes(fileSize)}
              </span>
            )}
          </div>

          <div className="p-4 sm:p-5">
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              aria-label="Pilih file Excel .xlsx"
              className="sr-only"
              tabIndex={-1}
              disabled={importLocked}
              onChange={handleInputChange}
            />

            {showDropzone ? (
              <>
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={cn(
                    "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors sm:py-9",
                    dragActive
                      ? "border-primary bg-primary-soft"
                      : "border-line-strong bg-surface-2/50",
                  )}
                >
                  <span
                    className="flex size-11 items-center justify-center rounded-xl border border-line bg-surface text-primary"
                    aria-hidden="true"
                  >
                    {phase === "parsing" ? (
                      <LoaderCircle className="size-5 animate-spin" />
                    ) : (
                      <Upload className="size-5" />
                    )}
                  </span>
                  <p className="mt-3 text-sm font-semibold text-ink" role={phase === "parsing" ? "status" : undefined}>
                    {phase === "parsing"
                      ? "Membaca file..."
                      : dragActive
                        ? "Lepaskan file di sini"
                        : "Tarik file .xlsx ke sini"}
                  </p>
                  <p className="mt-1 max-w-[54ch] text-pretty text-xs leading-relaxed text-muted">
                    {phase === "parsing"
                      ? `Memeriksa dan memvalidasi ${fileName}...`
                      : `atau pilih dari komputer. Hanya file .xlsx, maksimal ${formatBytes(MAX_IMPORT_FILE_BYTES)} dan ${MAX_IMPORT_ROW_COUNT.toLocaleString("id-ID")} baris data.`}
                  </p>
                  <Button
                    variant="secondary"
                    onClick={openPicker}
                    disabled={importLocked}
                    className="mt-4"
                  >
                    <Upload className="size-4" aria-hidden="true" />
                    {phase === "parsing" ? "Membaca..." : fileName ? "Pilih file lain" : "Pilih file Excel"}
                  </Button>
                  <p className="mt-2 text-[11px] text-muted">
                    File .xls, .csv, atau file kosong tidak didukung.
                  </p>
                </div>

                {fatalError && (
                  <InlineAlert tone="danger" className="mt-4">
                    <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
                    <span className="min-w-0 break-words">{fatalError}</span>
                  </InlineAlert>
                )}
              </>
            ) : (
              <>
                <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <FileText className="mt-0.5 size-4.5 shrink-0 text-primary" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink" title={fileName}>
                        {fileName}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted">
                        {formatBytes(fileSize)}
                        {sheetName ? ` · Sheet "${sheetName}"` : ""}
                        {phase === "importing"
                          ? " · Sedang diimpor"
                          : phase === "done"
                            ? " · Selesai diproses"
                            : ` · ${rows.length.toLocaleString("id-ID")} baris data terbaca`}
                      </p>
                    </div>
                  </div>
                  {phase === "preview" && (
                    <Button variant="secondary" size="sm" onClick={openPicker} className="shrink-0">
                      Ganti file
                    </Button>
                  )}
                </div>

                {phase === "preview" && (
                  <>
                    <div
                      className="mt-4 grid grid-cols-3 gap-2.5"
                      role="group"
                      aria-label="Ringkasan pratinjau impor"
                    >
                      <SummaryCard label="Baris terbaca" value={rows.length} toneClass="bg-surface-2" />
                      <SummaryCard
                        label="Siap diimpor"
                        value={validCount}
                        toneClass="bg-ok-soft"
                        labelClass="text-ok"
                      />
                      <SummaryCard
                        label="Tidak valid"
                        value={invalidCount}
                        toneClass={invalidCount > 0 ? "bg-danger-soft" : "bg-surface-2"}
                        labelClass={invalidCount > 0 ? "text-danger" : undefined}
                      />
                    </div>

                    <PreviewTable rows={rows} />

                    <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs leading-relaxed text-muted">
                        {invalidCount > 0
                          ? `${invalidCount} baris tidak valid tidak akan diimpor. Perbaiki di file lalu unggah ulang bila ingin mengimpor semuanya.`
                          : "Semua baris valid dan akan dikirim ke Google Sheets satu per satu."}
                      </p>
                      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
                        <Button
                          variant="secondary"
                          onClick={resetImport}
                          className="w-full sm:w-auto"
                        >
                          Batalkan
                        </Button>
                        <Button
                          onClick={() => void handleImport()}
                          disabled={validCount === 0}
                          className="w-full sm:w-auto"
                        >
                          <Upload className="size-4" aria-hidden="true" />
                          {validCount > 0
                            ? `Impor ${validCount} baris valid`
                            : "Tidak ada baris valid"}
                        </Button>
                      </div>
                    </div>
                  </>
                )}

                {phase === "importing" && (
                  <div
                    className="mt-4 rounded-xl border border-line bg-surface-2 p-4"
                    role="status"
                    aria-live="polite"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                        <LoaderCircle className="size-4 animate-spin text-primary" aria-hidden="true" />
                        Mengimpor {progress.done}/{progress.total}
                      </p>
                      <span className="tabular text-xs font-medium text-muted">
                        {progressPercent}%
                      </span>
                    </div>
                    <ProgressBar value={progressPercent} className="mt-3" label="Kemajuan impor" />
                    <p className="mt-2 text-xs leading-relaxed text-muted">
                      Jangan tutup tab ini sampai impor selesai. Data dikirim satu per satu ke
                      Google Sheets; baris yang selesai akan dilaporkan di bawah setelah semuanya
                      diproses.
                    </p>
                  </div>
                )}

                {phase === "done" && (
                  <>
                    <div
                      className="mt-4 grid grid-cols-3 gap-2.5"
                      role="group"
                      aria-label="Ringkasan hasil impor"
                    >
                      <SummaryCard
                        label="Berhasil"
                        value={createdCount}
                        toneClass="bg-ok-soft"
                        labelClass="text-ok"
                      />
                      <SummaryCard
                        label="Gagal"
                        value={failedCount}
                        toneClass={failedCount > 0 ? "bg-danger-soft" : "bg-surface-2"}
                        labelClass={failedCount > 0 ? "text-danger" : undefined}
                      />
                      <SummaryCard
                        label="Dilewati"
                        value={skippedCount}
                        toneClass="bg-surface-2"
                      />
                    </div>

                    {failedCount > 0 && (
                      <InlineAlert tone="warn" className="mt-4">
                        <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
                        <span className="min-w-0 break-words">
                          {failedCount} baris gagal dikirim ke Google Sheets. Periksa koneksi lalu
                          coba lagi dengan mengunggah ulang file yang hanya berisi baris gagal.
                          Hapus baris yang sudah berhasil dari file agar tidak dobel.
                        </span>
                      </InlineAlert>
                    )}

                    <div className="mt-4 overflow-hidden rounded-xl border border-line">
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[720px] border-collapse text-left text-[13px]">
                          <thead>
                            <tr className="border-b border-line bg-surface-2/70 text-xs text-muted">
                              <th scope="col" className="w-14 px-3 py-2.5 font-medium">
                                Baris
                              </th>
                              <th scope="col" className="min-w-[220px] px-3 py-2.5 font-medium">
                                Judul
                              </th>
                              <th scope="col" className="px-3 py-2.5 font-medium">
                                Status
                              </th>
                              <th scope="col" className="px-3 py-2.5 font-medium">
                                Keterangan
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-line">
                            {report.map((item) => {
                              const badge = REPORT_BADGE[item.status]
                              return (
                                <tr key={item.rowNumber} className="align-top">
                                  <td className="tabular px-3 py-2.5 text-xs font-medium text-muted">
                                    {item.rowNumber}
                                  </td>
                                  <td className="px-3 py-2.5">
                                    <p className="line-clamp-2 leading-snug font-medium text-ink">
                                      {item.judul}
                                    </p>
                                  </td>
                                  <td className="px-3 py-2.5">
                                    <Badge tone={badge.tone}>{badge.label}</Badge>
                                  </td>
                                  <td className="px-3 py-2.5 text-xs leading-relaxed break-words text-ink-soft">
                                    {item.message ?? "-"}
                                  </td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs leading-relaxed text-muted">
                        {skippedCount > 0
                          ? `${skippedCount} baris tidak valid dilewati dan tidak diimpor.`
                          : "Semua baris valid telah diproses."}
                      </p>
                      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
                        <Button
                          variant="secondary"
                          onClick={resetImport}
                          className="w-full sm:w-auto"
                        >
                          <Upload className="size-4" aria-hidden="true" />
                          Impor file lain
                        </Button>
                        <Button onClick={onExit} className="w-full sm:w-auto">
                          <LibraryBig className="size-4" aria-hidden="true" />
                          Kembali ke Bahan Ajar
                        </Button>
                      </div>
                    </div>
                  </>
                )}

                {phase === "done" && createdCount > 0 && failedCount === 0 && (
                  <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted">
                    <CircleCheck className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden="true" />
                    <span>
                      Semua data yang valid sudah masuk ke database utama dan langsung muncul di
                      daftar Bahan Ajar.
                    </span>
                  </p>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
