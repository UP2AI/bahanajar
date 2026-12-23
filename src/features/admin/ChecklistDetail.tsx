import * as React from "react"
import { ArrowBack, Pencil, Print, Trash2 } from "@/components/ui/icon"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PANEL_CLASS, ProgressBar } from "@/components/ui/misc"
import { cn } from "@/lib/cn"
import { CHECKLIST_SECTIONS, CHECKLIST_TITLE, checklistProgress } from "@/lib/checklist"
import { formatDateTime, relativeTime } from "@/lib/format"
import { formatPeople } from "@/lib/names"
import type { BahanAjar, Checklist } from "@/lib/types"

interface ChecklistDetailProps {
  checklist: Checklist
  /** Record Bahan Ajar yang tertaut (bila masih ada di database utama). */
  record?: BahanAjar | null
  backLabel: string
  onBack: () => void
  onEdit: () => void
  onDelete: () => void
  onPrint: () => void
}

function DetailItem({
  label,
  children,
  full,
}: {
  label: string
  children: React.ReactNode
  full?: boolean
}) {
  return (
    <div className={full ? "sm:col-span-2" : undefined}>
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd className="mt-1 text-sm leading-relaxed break-words text-ink">{children}</dd>
    </div>
  )
}

function ValueText({ value }: { value: string }) {
  if (!value.trim()) return <span className="text-muted">-</span>
  return <span className="whitespace-pre-line">{value.trim()}</span>
}

function Mark({ tone, label }: { tone: "ok" | "danger"; label: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      className={cn(
        "inline-flex size-6 items-center justify-center rounded-full text-sm font-bold",
        tone === "ok" ? "bg-ok-soft text-ok" : "bg-danger-soft text-danger",
      )}
    >
      ✓
    </span>
  )
}

/**
 * Halaman penuh detail checklist: identitas, ringkasan progres, dan tabel butir
 * yang mengikuti tata letak template "Lembar Checklist".
 */
export function ChecklistDetail({
  checklist,
  record,
  backLabel,
  onBack,
  onEdit,
  onDelete,
  onPrint,
}: ChecklistDetailProps) {
  const progress = React.useMemo(() => checklistProgress(checklist.ITEMS), [checklist.ITEMS])
  const title = checklist.JUDUL.trim() || "(Tanpa judul)"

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
          {backLabel}
        </Button>
      </div>

      <div className="flex flex-col gap-5">
        <section className={cn(PANEL_CLASS, "p-5 sm:p-6")} aria-labelledby="checklist-judul">
          <p className="text-xs font-medium text-muted">Detail checklist</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {record?.JENIS_BAHAN_AJAR && <Badge tone="neutral">{record.JENIS_BAHAN_AJAR}</Badge>}
            {record?.PRODI && <Badge tone="primary">{record.PRODI}</Badge>}
            {!record && checklist.ID_BAHAN_AJAR && (
              <Badge tone="warn">Data bahan ajar tidak ditemukan</Badge>
            )}
            <Badge tone={progress.unchecked === 0 ? "ok" : "info"}>
              {progress.checked}/{progress.total} diperiksa
            </Badge>
          </div>
          <h1
            id="checklist-judul"
            className="font-display mt-3 text-[1.55rem] leading-snug font-semibold text-balance text-ink sm:text-[1.9rem]"
          >
            {title}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Checklist kelengkapan bahan ajar. Butir yang belum ditandai dihitung belum diperiksa.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-3">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[11px] font-medium text-muted">Diperiksa</p>
                <p className="tabular text-sm font-semibold text-ink">
                  {progress.checked}/{progress.total}
                </p>
              </div>
              <ProgressBar
                value={progress.percent}
                className="mt-2.5"
                tone={progress.unchecked === 0 ? "ok" : "auto"}
                label="Progres checklist"
              />
            </div>
            <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-3">
              <p className="text-[11px] font-medium text-muted">Ada</p>
              <p className="tabular mt-1 text-xl leading-none font-semibold text-ok">
                {progress.ada}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-3">
              <p className="text-[11px] font-medium text-muted">Tidak Ada</p>
              <p className="tabular mt-1 text-xl leading-none font-semibold text-danger">
                {progress.tidak}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-3">
              <p className="text-[11px] font-medium text-muted">Belum diperiksa</p>
              <p className="tabular mt-1 text-xl leading-none font-semibold text-ink">
                {progress.unchecked}
              </p>
            </div>
          </div>

          <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 border-t border-line pt-4 sm:grid-cols-2">
            <DetailItem label="Nama Mata Kuliah Terkait">
              <ValueText value={checklist.MATA_KULIAH} />
            </DetailItem>
            <DetailItem label="Nama Reviewer Keilmuan">
              <ValueText value={formatPeople(checklist.REVIEWER_KEILMUAN)} />
            </DetailItem>
            <DetailItem label="Judul Buku Ajar/Modul Ajar/Diktat" full>
              <ValueText value={checklist.JUDUL} />
            </DetailItem>
            <DetailItem label="Nama Penulis" full>
              <ValueText value={formatPeople(checklist.NAMA_PENULIS)} />
            </DetailItem>
            <DetailItem label="Nama Editor">
              <ValueText value={formatPeople(checklist.EDITOR)} />
            </DetailItem>
            <DetailItem label="Nama Editor Tata Letak">
              <ValueText value={formatPeople(checklist.EDITOR_TATA_LETAK)} />
            </DetailItem>
          </dl>

          <div className="mt-5 flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="danger-soft"
                onClick={onDelete}
                className="w-full sm:w-auto"
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Hapus
              </Button>
              <Button variant="secondary" onClick={onPrint} className="w-full sm:w-auto">
                <Print className="size-4" aria-hidden="true" />
                Cetak / Simpan PDF
              </Button>
            </div>
            <Button onClick={onEdit} className="w-full sm:w-auto">
              <Pencil className="size-4" aria-hidden="true" />
              Edit checklist
            </Button>
          </div>

          <div className="mt-4 flex flex-col gap-1 border-t border-line pt-4 text-[11px] leading-relaxed text-muted">
            <span>Dibuat: {formatDateTime(checklist.CREATED_AT)}</span>
            <span>
              Terakhir diperbarui: {formatDateTime(checklist.UPDATED_AT)} (
              {relativeTime(checklist.UPDATED_AT)})
            </span>
            {checklist.ID && <span className="font-mono break-all">ID: {checklist.ID}</span>}
          </div>
        </section>

        <section className={cn(PANEL_CLASS, "overflow-hidden")} aria-labelledby="checklist-lembar">
          <div className="border-b border-line px-4 py-3.5 sm:px-5">
            <h2 id="checklist-lembar" className="text-sm font-semibold text-ink">
              {CHECKLIST_TITLE}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Tanda ✓ pada kolom Ada atau Tidak Ada mengikuti isian checklist. Gunakan tombol
              Cetak / Simpan PDF untuk mencetak lembar ini sesuai template.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-line bg-surface-2/70 text-xs text-muted">
                  <th scope="col" className="w-12 px-3 py-2.5 text-center font-medium">
                    No.
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    Aspek Buku Ajar
                  </th>
                  <th scope="col" className="w-16 px-3 py-2.5 text-center font-medium">
                    Ada
                  </th>
                  <th scope="col" className="w-20 px-3 py-2.5 text-center font-medium">
                    Tidak Ada
                  </th>
                  <th scope="col" className="w-[30%] px-3 py-2.5 font-medium">
                    Komentar
                  </th>
                </tr>
              </thead>
              <tbody>
                {CHECKLIST_SECTIONS.map((section) => (
                  <React.Fragment key={section.code}>
                    <tr className="border-b border-line bg-surface-2">
                      <td className="px-3 py-2 text-center text-xs font-semibold text-ink">
                        {section.code}.
                      </td>
                      <td colSpan={4} className="px-3 py-2 text-[13px] font-semibold text-ink">
                        {section.title}
                      </td>
                    </tr>
                    {section.items.map((item) => {
                      const state = checklist.ITEMS[item.key]
                      const status = state?.status ?? ""
                      const komentar = state?.komentar.trim() ?? ""
                      return (
                        <tr key={item.key} className="border-b border-line align-top">
                          <td className="px-3 py-3" />
                          <td className="px-3 py-3 text-[13px] leading-relaxed text-ink">
                            {item.label}
                          </td>
                          <td className="px-3 py-3 text-center">
                            {status === "ada" && <Mark tone="ok" label="Ada" />}
                          </td>
                          <td className="px-3 py-3 text-center">
                            {status === "tidak" && <Mark tone="danger" label="Tidak Ada" />}
                          </td>
                          <td className="px-3 py-3 text-xs leading-relaxed break-words whitespace-pre-line text-ink-soft">
                            {komentar || <span className="text-muted">-</span>}
                          </td>
                        </tr>
                      )
                    })}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  )
}
