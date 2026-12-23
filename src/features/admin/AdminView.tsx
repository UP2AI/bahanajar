import * as React from "react"
import {
  ArrowBack,
  Construction,
  FormatListBulleted,
  Payments,
  TaskAlt,
  Trash2,
  type IconComponent,
} from "@/components/ui/icon"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/overlay"
import { EmptyState, PageHeader, PANEL_CLASS } from "@/components/ui/misc"
import { friendlyMessage } from "@/lib/api"
import { cn } from "@/lib/cn"
import { checklistPayloadFromRecord, toChecklistPayload } from "@/lib/checklist"
import { openChecklistPrint } from "@/lib/checklist-print"
import {
  honorPayloadFromRecord,
  honorToPayload,
} from "@/lib/honor"
import { openHonorPrint } from "@/lib/honor-print"
import { recordTeamNames } from "@/lib/names"
import { useToast } from "@/lib/toast"
import type {
  BahanAjar,
  Checklist,
  ChecklistPayload,
  Honor,
  HonorPayload,
} from "@/lib/types"
import { useChecklists } from "@/store/checklist-store"
import { useHonors } from "@/store/honor-store"
import { useRecords } from "@/store/records-store"
import { ChecklistDetail } from "./ChecklistDetail"
import { ChecklistForm } from "./ChecklistForm"
import { ChecklistList } from "./ChecklistList"
import { ChecklistPick } from "./ChecklistPick"
import { HonorDetail } from "./HonorDetail"
import { HonorForm } from "./HonorForm"
import { HonorList } from "./HonorList"
import { HonorPick } from "./HonorPick"

type AdminTab = "checklist" | "persekot" | "honor"

type AdminPage =
  | { kind: "list" }
  | { kind: "pick" }
  | { kind: "create"; recordId: string }
  | { kind: "edit"; id: string; from: "list" | "detail" }
  | { kind: "detail"; id: string }
  | { kind: "honorPick" }
  | { kind: "honorCreate"; recordId: string }
  | { kind: "honorEdit"; id: string; from: "list" | "detail" }
  | { kind: "honorDetail"; id: string }

const TABS: { id: AdminTab; label: string; icon: IconComponent }[] = [
  { id: "checklist", label: "Daftar checklist", icon: TaskAlt },
  { id: "persekot", label: "Persekot", icon: Payments },
  { id: "honor", label: "Daftar honor", icon: FormatListBulleted },
]

const UPCOMING_PERSEKOT: { title: string; description: string; icon: IconComponent } = {
  icon: Payments,
  title: "Persekot",
  description:
    "Pencatatan persekot dan penyelesaiannya untuk setiap bahan ajar yang dikelola.",
}

function UpcomingPanel({
  item,
}: {
  item: { title: string; description: string; icon: IconComponent }
}) {
  const Icon = item.icon
  const headingId = `admin-upcoming-${item.title.toLowerCase().replace(/\s+/g, "-")}`
  return (
    <section aria-labelledby={headingId} className={cn(PANEL_CLASS, "overflow-hidden p-5 sm:p-7")}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div
          className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brass-soft text-brass"
          aria-hidden="true"
        >
          <Icon className="size-6" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id={headingId} className="text-[15px] font-semibold text-ink sm:text-base">
              {item.title}
            </h2>
            <Badge tone="brass" className="gap-1.5 px-2.5 py-0.5">
              <Construction className="size-3" aria-hidden="true" />
              Segera
            </Badge>
          </div>
          <p className="mt-1.5 max-w-[68ch] text-[13px] leading-relaxed text-pretty text-muted">
            {item.description} Fitur ini sedang dalam pengembangan dan belum terhubung ke data apa
            pun. Menu Daftar checklist dan Daftar honor sudah dapat digunakan.
          </p>
        </div>
      </div>
    </section>
  )
}

function MissingAdminPage({
  title,
  description,
  backLabel,
  onBack,
  icon,
}: {
  title: string
  description: string
  backLabel: string
  onBack: () => void
  icon: React.ReactNode
}) {
  return (
    <div className="animate-rise mx-auto w-full max-w-3xl">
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
      <div className={PANEL_CLASS}>
        <EmptyState
          icon={icon}
          title={title}
          description={description}
          action={<Button onClick={onBack}>{backLabel}</Button>}
        />
      </div>
    </div>
  )
}

/**
 * Halaman Administrasi dengan tiga tab: Daftar checklist (aktif), Persekot
 * (segera), dan Daftar honor (aktif). Daftar honor mencakup pemilihan bahan
 * ajar, formulir penerima honor dengan perhitungan PPh, halaman detail, cetak
 * lembar honor, dan hapus.
 */
export function AdminView() {
  const { checklists, refreshChecklists, createChecklist, updateChecklist, removeChecklist } =
    useChecklists()
  const {
    honors,
    refreshHonors,
    refreshReference,
    reference,
    createHonor,
    updateHonor,
    removeHonor,
  } = useHonors()
  const { records } = useRecords()
  const toast = useToast()

  const [tab, setTab] = React.useState<AdminTab>("checklist")
  const [page, setPage] = React.useState<AdminPage>({ kind: "list" })

  // Konfirmasi hapus checklist
  const [confirm, setConfirm] = React.useState<Checklist | null>(null)
  const [confirmBusy, setConfirmBusy] = React.useState(false)
  const [confirmError, setConfirmError] = React.useState<string | null>(null)

  // Konfirmasi hapus daftar honor
  const [confirmHonor, setConfirmHonor] = React.useState<Honor | null>(null)
  const [confirmHonorBusy, setConfirmHonorBusy] = React.useState(false)
  const [confirmHonorError, setConfirmHonorError] = React.useState<string | null>(null)

  // Segarkan daftar checklist setiap kali halaman Administrasi dibuka.
  React.useEffect(() => {
    void refreshChecklists()
  }, [refreshChecklists])

  // Segarkan daftar honor & referensi setiap kali tab Daftar honor dibuka.
  React.useEffect(() => {
    if (tab !== "honor") return
    void refreshHonors()
    void refreshReference()
  }, [tab, refreshHonors, refreshReference])

  const go = React.useCallback((next: AdminPage) => {
    setPage(next)
    window.scrollTo(0, 0)
  }, [])

  function handleTabKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
    event.preventDefault()
    const index = TABS.findIndex((item) => item.id === tab)
    const offset = event.key === "ArrowRight" ? 1 : -1
    const next = TABS[(index + offset + TABS.length) % TABS.length]
    setTab(next.id)
    window.setTimeout(() => document.getElementById(`admin-tab-${next.id}`)?.focus(), 0)
  }

  // ------------------------------------------------------------------
  // Checklist: hapus & cetak
  // ------------------------------------------------------------------
  const askDelete = React.useCallback((checklist: Checklist) => {
    setConfirmError(null)
    setConfirm(checklist)
  }, [])

  const closeConfirm = React.useCallback(() => {
    if (confirmBusy) return
    setConfirm(null)
    setConfirmError(null)
  }, [confirmBusy])

  async function runDelete() {
    if (!confirm || confirmBusy) return
    const target = confirm
    const closesSubpage =
      page.kind === "detail" || page.kind === "edit" ? page.id === target.ID : false
    setConfirmBusy(true)
    setConfirmError(null)
    try {
      await removeChecklist(target.ID)
      toast.success(
        "Checklist dihapus",
        `Checklist "${target.JUDUL.trim() || "tanpa judul"}" dihapus dari database.`,
      )
      setConfirm(null)
      if (closesSubpage) {
        setPage({ kind: "list" })
        window.scrollTo(0, 0)
      }
    } catch (err) {
      setConfirmError(friendlyMessage(err))
    } finally {
      setConfirmBusy(false)
    }
  }

  const handlePrint = React.useCallback(
    (checklist: Checklist) => {
      try {
        const opened = openChecklistPrint(checklist)
        if (!opened) {
          toast.error(
            "Jendela cetak diblokir",
            "Izinkan pop-up untuk situs ini, lalu klik Cetak / Simpan PDF di halaman detail.",
          )
        }
      } catch (err) {
        toast.error("Gagal membuka jendela cetak", friendlyMessage(err))
      }
    },
    [toast],
  )

  // Simpan checklist baru, lalu langsung buka lembar cetak (simpan & printout).
  const handleCreateSubmit = React.useCallback(
    async (payload: ChecklistPayload) => {
      const created = await createChecklist(payload)
      toast.success(
        "Checklist dibuat",
        `Checklist untuk "${created.JUDUL.trim() || "bahan ajar"}" tersimpan di database.`,
      )
      setPage({ kind: "detail", id: created.ID })
      window.scrollTo(0, 0)
      handlePrint(created)
    },
    [createChecklist, toast, handlePrint],
  )

  // ------------------------------------------------------------------
  // Daftar honor: hapus & cetak
  // ------------------------------------------------------------------
  const askDeleteHonor = React.useCallback((honor: Honor) => {
    setConfirmHonorError(null)
    setConfirmHonor(honor)
  }, [])

  const closeConfirmHonor = React.useCallback(() => {
    if (confirmHonorBusy) return
    setConfirmHonor(null)
    setConfirmHonorError(null)
  }, [confirmHonorBusy])

  async function runDeleteHonor() {
    if (!confirmHonor || confirmHonorBusy) return
    const target = confirmHonor
    const closesSubpage =
      page.kind === "honorDetail" || page.kind === "honorEdit"
        ? page.id === target.ID
        : false
    setConfirmHonorBusy(true)
    setConfirmHonorError(null)
    try {
      await removeHonor(target.ID)
      toast.success(
        "Daftar honor dihapus",
        `Daftar honor "${target.JUDUL.trim() || "tanpa judul"}" dihapus dari database.`,
      )
      setConfirmHonor(null)
      if (closesSubpage) {
        setPage({ kind: "list" })
        window.scrollTo(0, 0)
      }
    } catch (err) {
      setConfirmHonorError(friendlyMessage(err))
    } finally {
      setConfirmHonorBusy(false)
    }
  }

  const handlePrintHonor = React.useCallback(
    (honor: Honor) => {
      try {
        const opened = openHonorPrint(honor, reference)
        if (!opened) {
          toast.error(
            "Jendela cetak diblokir",
            "Izinkan pop-up untuk situs ini, lalu klik Cetak / Simpan PDF di halaman detail.",
          )
        }
      } catch (err) {
        toast.error("Gagal membuka jendela cetak", friendlyMessage(err))
      }
    },
    [reference, toast],
  )

  const handleHonorCreateSubmit = React.useCallback(
    async (payload: HonorPayload) => {
      const created = await createHonor(payload)
      toast.success(
        "Daftar honor dibuat",
        `Daftar honor untuk "${created.JUDUL.trim() || "bahan ajar"}" tersimpan di database.`,
      )
      setPage({ kind: "honorDetail", id: created.ID })
      window.scrollTo(0, 0)
      handlePrintHonor(created)
    },
    [createHonor, toast, handlePrintHonor],
  )

  // ------------------------------------------------------------------
  // Target halaman aktif
  // ------------------------------------------------------------------
  const isList = page.kind === "list"
  const detailTarget =
    page.kind === "detail" ? checklists.find((item) => item.ID === page.id) : undefined
  const editTarget =
    page.kind === "edit" ? checklists.find((item) => item.ID === page.id) : undefined
  const createRecord =
    page.kind === "create" ? records.find((record) => record.ID === page.recordId) : undefined
  const editRecordSource = editTarget
    ? records.find((record) => record.ID === editTarget.ID_BAHAN_AJAR) ?? null
    : null

  const honorDetailTarget =
    page.kind === "honorDetail" ? honors.find((item) => item.ID === page.id) : undefined
  const honorEditTarget =
    page.kind === "honorEdit" ? honors.find((item) => item.ID === page.id) : undefined
  const honorCreateRecord =
    page.kind === "honorCreate"
      ? records.find((record) => record.ID === page.recordId)
      : undefined
  const honorEditRecordSource = honorEditTarget
    ? records.find((record) => record.ID === honorEditTarget.ID_BAHAN_AJAR) ?? null
    : null

  return (
    <div>
      {/* Halaman utama Administrasi tetap terpasang (tersembunyi) saat subhalaman terbuka
          agar pencarian dan nomor halaman daftar tidak hilang ketika kembali. */}
      <div hidden={!isList}>
        <PageHeader
          title="Administrasi"
          description="Kelengkapan administrasi bahan ajar: daftar checklist dan daftar honor yang terhubung ke data Bahan Ajar, serta persekot yang segera menyusul. Nama penulis, reviewer, editor, dan editor tata letak dipilih dari tim bahan ajar masing-masing."
        />

        <div
          role="tablist"
          aria-label="Bagian administrasi"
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
                id={`admin-tab-${item.id}`}
                aria-selected={selected}
                aria-controls={`admin-panel-${item.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setTab(item.id)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors",
                  selected
                    ? "bg-primary text-on-primary"
                    : "text-ink-soft hover:bg-surface-2 hover:text-ink",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                {item.label}
                {item.id === "persekot" && (
                  <span className="rounded-full bg-brass-soft px-1.5 py-0.5 text-[10px] leading-none font-semibold text-brass">
                    Segera
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <div
          role="tabpanel"
          id="admin-panel-checklist"
          aria-labelledby="admin-tab-checklist"
          hidden={tab !== "checklist"}
        >
          <ChecklistList
            onCreate={() => go({ kind: "pick" })}
            onOpenDetail={(checklist) => go({ kind: "detail", id: checklist.ID })}
            onEdit={(checklist) => go({ kind: "edit", id: checklist.ID, from: "list" })}
            onDelete={askDelete}
          />
        </div>

        <div
          role="tabpanel"
          id="admin-panel-persekot"
          aria-labelledby="admin-tab-persekot"
          hidden={tab !== "persekot"}
        >
          <UpcomingPanel item={UPCOMING_PERSEKOT} />
        </div>

        <div
          role="tabpanel"
          id="admin-panel-honor"
          aria-labelledby="admin-tab-honor"
          hidden={tab !== "honor"}
        >
          <HonorList
            onCreate={() => go({ kind: "honorPick" })}
            onOpenDetail={(honor) => go({ kind: "honorDetail", id: honor.ID })}
            onEdit={(honor) => go({ kind: "honorEdit", id: honor.ID, from: "list" })}
            onDelete={askDeleteHonor}
            onPrint={handlePrintHonor}
          />
        </div>
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* Halaman Daftar checklist                                          */}
      {/* ---------------------------------------------------------------- */}
      {page.kind === "pick" && (
        <ChecklistPick
          onBack={() => go({ kind: "list" })}
          onSelect={(record: BahanAjar) => go({ kind: "create", recordId: record.ID })}
          onOpenExisting={(checklist) => go({ kind: "detail", id: checklist.ID })}
        />
      )}

      {page.kind === "create" &&
        (createRecord ? (
          <ChecklistForm
            key={`create-${createRecord.ID}`}
            mode="create"
            initial={checklistPayloadFromRecord(createRecord)}
            sourceRecord={createRecord}
            teamNames={recordTeamNames(createRecord)}
            backLabel="Kembali ke daftar checklist"
            onCancel={() => go({ kind: "list" })}
            onSubmit={handleCreateSubmit}
          />
        ) : (
          <MissingAdminPage
            icon={<TaskAlt className="size-5" aria-hidden="true" />}
            title="Bahan ajar tidak ditemukan"
            description="Bahan ajar yang dipilih sudah tidak ada di database utama. Kembali ke daftar checklist lalu pilih bahan ajar lain."
            backLabel="Kembali ke daftar checklist"
            onBack={() => go({ kind: "list" })}
          />
        ))}

      {page.kind === "edit" &&
        (editTarget ? (
          <ChecklistForm
            key={`edit-${editTarget.ID}`}
            mode="edit"
            initial={toChecklistPayload(editTarget)}
            sourceRecord={editRecordSource}
            teamNames={editRecordSource ? recordTeamNames(editRecordSource) : []}
            backLabel={
              page.from === "detail"
                ? "Kembali ke detail checklist"
                : "Kembali ke daftar checklist"
            }
            onCancel={() =>
              go(page.from === "detail" ? { kind: "detail", id: editTarget.ID } : { kind: "list" })
            }
            onSubmit={async (payload) => {
              const updated = await updateChecklist(editTarget.ID, payload)
              toast.success(
                "Perubahan checklist disimpan",
                `Checklist "${updated.JUDUL.trim() || "bahan ajar"}" berhasil diperbarui.`,
              )
              go({ kind: "detail", id: updated.ID })
              handlePrint(updated)
            }}
          />
        ) : (
          <MissingAdminPage
            icon={<TaskAlt className="size-5" aria-hidden="true" />}
            title="Checklist tidak ditemukan"
            description="Checklist yang ingin diedit sudah tidak ada di daftar. Kembali ke daftar checklist untuk melihat data terbaru."
            backLabel="Kembali ke daftar checklist"
            onBack={() => go({ kind: "list" })}
          />
        ))}

      {page.kind === "detail" &&
        (detailTarget ? (
          <ChecklistDetail
            checklist={detailTarget}
            record={records.find((record) => record.ID === detailTarget.ID_BAHAN_AJAR) ?? null}
            backLabel="Kembali ke daftar checklist"
            onBack={() => go({ kind: "list" })}
            onEdit={() => go({ kind: "edit", id: detailTarget.ID, from: "detail" })}
            onDelete={() => askDelete(detailTarget)}
            onPrint={() => handlePrint(detailTarget)}
          />
        ) : (
          <MissingAdminPage
            icon={<TaskAlt className="size-5" aria-hidden="true" />}
            title="Checklist tidak ditemukan"
            description="Checklist ini mungkin sudah dihapus atau diubah di tempat lain. Kembali ke daftar checklist untuk melihat data terbaru."
            backLabel="Kembali ke daftar checklist"
            onBack={() => go({ kind: "list" })}
          />
        ))}

      {/* ---------------------------------------------------------------- */}
      {/* Halaman Daftar honor                                              */}
      {/* ---------------------------------------------------------------- */}
      {page.kind === "honorPick" && (
        <HonorPick
          onBack={() => go({ kind: "list" })}
          onSelect={(record: BahanAjar) => go({ kind: "honorCreate", recordId: record.ID })}
        />
      )}

      {page.kind === "honorCreate" &&
        (honorCreateRecord ? (
          <HonorForm
            key={`honor-create-${honorCreateRecord.ID}`}
            mode="create"
            initial={honorPayloadFromRecord(honorCreateRecord, reference)}
            sourceRecord={honorCreateRecord}
            teamNames={recordTeamNames(honorCreateRecord)}
            reference={reference}
            backLabel="Kembali ke daftar honor"
            onCancel={() => go({ kind: "list" })}
            onSubmit={handleHonorCreateSubmit}
          />
        ) : (
          <MissingAdminPage
            icon={<FormatListBulleted className="size-5" aria-hidden="true" />}
            title="Bahan ajar tidak ditemukan"
            description="Bahan ajar yang dipilih sudah tidak ada di database utama. Kembali ke daftar honor lalu pilih bahan ajar lain."
            backLabel="Kembali ke daftar honor"
            onBack={() => go({ kind: "list" })}
          />
        ))}

      {page.kind === "honorEdit" &&
        (honorEditTarget ? (
          <HonorForm
            key={`honor-edit-${honorEditTarget.ID}`}
            mode="edit"
            initial={honorToPayload(honorEditTarget)}
            sourceRecord={honorEditRecordSource}
            teamNames={
              honorEditRecordSource ? recordTeamNames(honorEditRecordSource) : []
            }
            reference={reference}
            backLabel={
              page.from === "detail"
                ? "Kembali ke detail daftar honor"
                : "Kembali ke daftar honor"
            }
            onCancel={() =>
              go(
                page.from === "detail"
                  ? { kind: "honorDetail", id: honorEditTarget.ID }
                  : { kind: "list" },
              )
            }
            onSubmit={async (payload) => {
              const updated = await updateHonor(honorEditTarget.ID, payload)
              toast.success(
                "Perubahan daftar honor disimpan",
                `Daftar honor "${updated.JUDUL.trim() || "tanpa judul"}" berhasil diperbarui.`,
              )
              go({ kind: "honorDetail", id: updated.ID })
              handlePrintHonor(updated)
            }}
          />
        ) : (
          <MissingAdminPage
            icon={<FormatListBulleted className="size-5" aria-hidden="true" />}
            title="Daftar honor tidak ditemukan"
            description="Daftar honor yang ingin diedit sudah tidak ada di daftar. Kembali ke daftar honor untuk melihat data terbaru."
            backLabel="Kembali ke daftar honor"
            onBack={() => go({ kind: "list" })}
          />
        ))}

      {page.kind === "honorDetail" &&
        (honorDetailTarget ? (
          <HonorDetail
            honor={honorDetailTarget}
            record={
              records.find((record) => record.ID === honorDetailTarget.ID_BAHAN_AJAR) ?? null
            }
            reference={reference}
            backLabel="Kembali ke daftar honor"
            onBack={() => go({ kind: "list" })}
            onEdit={() =>
              go({ kind: "honorEdit", id: honorDetailTarget.ID, from: "detail" })
            }
            onDelete={() => askDeleteHonor(honorDetailTarget)}
            onPrint={() => handlePrintHonor(honorDetailTarget)}
          />
        ) : (
          <MissingAdminPage
            icon={<FormatListBulleted className="size-5" aria-hidden="true" />}
            title="Daftar honor tidak ditemukan"
            description="Daftar honor ini mungkin sudah dihapus atau diubah di tempat lain. Kembali ke daftar honor untuk melihat data terbaru."
            backLabel="Kembali ke daftar honor"
            onBack={() => go({ kind: "list" })}
          />
        ))}

      {confirm && (
        <ConfirmDialog
          tone="danger"
          icon={<Trash2 className="size-5" aria-hidden="true" />}
          title="Hapus checklist ini?"
          description={
            <>
              <span className="font-medium text-ink">
                "{confirm.JUDUL.trim() || "(Tanpa judul)"}"
              </span>{" "}
              akan dihapus dari daftar checklist. Tindakan ini tidak dapat dibatalkan.
            </>
          }
          confirmLabel="Hapus checklist"
          busyLabel="Menghapus..."
          busy={confirmBusy}
          error={confirmError}
          onConfirm={() => void runDelete()}
          onCancel={closeConfirm}
        />
      )}

      {confirmHonor && (
        <ConfirmDialog
          tone="danger"
          icon={<Trash2 className="size-5" aria-hidden="true" />}
          title="Hapus daftar honor ini?"
          description={
            <>
              <span className="font-medium text-ink">
                "{confirmHonor.JUDUL.trim() || "(Tanpa judul)"}"
              </span>{" "}
              akan dihapus dari daftar honor beserta {confirmHonor.ROWS.length} baris penerima di
              dalamnya. Tindakan ini tidak dapat dibatalkan.
            </>
          }
          confirmLabel="Hapus daftar honor"
          busyLabel="Menghapus..."
          busy={confirmHonorBusy}
          error={confirmHonorError}
          onConfirm={() => void runDeleteHonor()}
          onCancel={closeConfirmHonor}
        />
      )}
    </div>
  )
}
