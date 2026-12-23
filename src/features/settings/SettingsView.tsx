import * as React from "react"
import {
  Check,
  CircleAlert,
  CircleCheck,
  Copy,
  Eye,
  EyeOff,
  Key,
  LogOut,
  Monitor,
  Moon,
  NetworkCheck,
  RefreshCw,
  RestartAlt,
  Save,
  ShieldCheck,
  Sun,
} from "@/components/ui/icon"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, Input, Select } from "@/components/ui/form-controls"
import { PageHeader, PANEL_CLASS } from "@/components/ui/misc"
import { ConfirmDialog } from "@/components/ui/overlay"
import {
  api,
  ApiError,
  connectionHint,
  friendlyMessage,
  normalizeApiUrl,
  type ApiErrorKind,
} from "@/lib/api"
import { cn } from "@/lib/cn"
import { APP_VERSION } from "@/lib/constants"
import { formatDateTime, relativeTime } from "@/lib/format"
import {
  clearLocalPreferences,
  SYNC_INTERVAL_OPTIONS,
  type SyncIntervalMinutes,
  type ThemePreference,
} from "@/lib/storage"
import { useTheme } from "@/lib/theme"
import { useToast } from "@/lib/toast"
import type { Session } from "@/store/records-store"
import { useRecords } from "@/store/records-store"
import { HonorReferencePanel } from "./HonorReferencePanel"

const THEME_OPTIONS: {
  value: ThemePreference
  label: string
  description: string
  icon: React.ReactNode
}[] = [
  {
    value: "light",
    label: "Terang",
    description: "Tampilan kertas terang",
    icon: <Sun className="size-4.5" aria-hidden="true" />,
  },
  {
    value: "dark",
    label: "Gelap",
    description: "Nyaman di ruangan redup",
    icon: <Moon className="size-4.5" aria-hidden="true" />,
  },
  {
    value: "system",
    label: "Ikut sistem",
    description: "Mengikuti pengaturan perangkat",
    icon: <Monitor className="size-4.5" aria-hidden="true" />,
  },
]

const INTERVAL_OPTION_LABEL: Record<SyncIntervalMinutes, string> = {
  0: "Manual",
  5: "Setiap 5 menit",
  15: "Setiap 15 menit",
}

const INTERVAL_LABEL: Record<SyncIntervalMinutes, string> = {
  0: "Manual (hanya saat tombol sinkron ditekan)",
  5: "Setiap 5 menit",
  15: "Setiap 15 menit",
}

function SettingRow({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5 border-b border-line py-3 first:pt-0 last:border-b-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <dt className="shrink-0 text-[13px] text-muted">{label}</dt>
      <dd className="min-w-0 text-[13px] text-ink sm:text-right">{children}</dd>
    </div>
  )
}

interface SettingsViewProps {
  session: Session
  syncInterval: SyncIntervalMinutes
  onSyncIntervalChange: (minutes: SyncIntervalMinutes) => void
  onSessionChange: (url: string, key: string, remember: boolean) => Promise<void>
  onLogout: () => void
}

export function SettingsView({
  session,
  syncInterval,
  onSyncIntervalChange,
  onSessionChange,
  onLogout,
}: SettingsViewProps) {
  const { records, archive, error, lastSync, syncing, refresh } = useRecords()
  const { theme, setTheme } = useTheme()
  const toast = useToast()

  // Form koneksi
  const [url, setUrl] = React.useState(session.url)
  const [keyInput, setKeyInput] = React.useState(session.key)
  const [remember, setRemember] = React.useState(session.remembered)
  const [showKey, setShowKey] = React.useState(false)
  const [urlError, setUrlError] = React.useState<string | null>(null)
  const [keyError, setKeyError] = React.useState<string | null>(null)
  const [testing, setTesting] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [tested, setTested] = React.useState<{ url: string; key: string; count: number } | null>(
    null,
  )
  const [testError, setTestError] = React.useState<string | null>(null)
  const [testErrorKind, setTestErrorKind] = React.useState<ApiErrorKind | null>(null)
  const [saveError, setSaveError] = React.useState<string | null>(null)

  // Lain-lain
  const [copied, setCopied] = React.useState(false)
  const [resetOpen, setResetOpen] = React.useState(false)
  const aliveRef = React.useRef(true)

  React.useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
    }
  }, [])

  const normalizedUrl = React.useMemo(() => {
    try {
      return normalizeApiUrl(url)
    } catch {
      return null
    }
  }, [url])

  const trimmedKey = keyInput.trim()
  const testedOk =
    tested !== null &&
    normalizedUrl !== null &&
    tested.url === normalizedUrl &&
    tested.key === trimmedKey
  const changed =
    (normalizedUrl ?? url.trim()) !== session.url ||
    trimmedKey !== session.key ||
    remember !== session.remembered
  const canSave = testedOk && changed && !testing && !saving

  function clearTestFeedback() {
    setTested(null)
    setTestError(null)
    setTestErrorKind(null)
    setSaveError(null)
  }

  function handleUrlChange(value: string) {
    setUrl(value)
    setUrlError(null)
    clearTestFeedback()
  }

  function handleKeyChange(value: string) {
    setKeyInput(value)
    setKeyError(null)
    clearTestFeedback()
  }

  function handleRememberChange(value: boolean) {
    setRemember(value)
    setSaveError(null)
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(session.url)
      setCopied(true)
      toast.success("Alamat Web App disalin")
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error("Gagal menyalin otomatis", "Pilih dan salin alamat dari kotak secara manual.")
    }
  }

  async function handleSync() {
    const ok = await refresh()
    if (ok) toast.success("Data tersinkron", "Data terbaru sudah dimuat dari Google Sheets.")
    else toast.error("Sinkronisasi gagal", "Periksa koneksi internet lalu coba lagi.")
  }

  async function handleTest() {
    if (testing || saving) return
    setSaveError(null)
    setTestError(null)
    setTestErrorKind(null)
    setTested(null)

    let targetUrl = ""
    let nextUrlError: string | null = null
    try {
      targetUrl = normalizeApiUrl(url)
    } catch (err) {
      nextUrlError = friendlyMessage(err)
    }
    const nextKeyError = trimmedKey
      ? null
      : "Signature Key wajib diisi untuk menguji koneksi."
    setUrlError(nextUrlError)
    setKeyError(nextKeyError)
    if (nextUrlError || nextKeyError) return

    setTesting(true)
    try {
      const rows = await api.readAll({ url: targetUrl, key: trimmedKey })
      if (!aliveRef.current) return
      setTested({ url: targetUrl, key: trimmedKey, count: rows.length })
    } catch (err) {
      if (!aliveRef.current) return
      setTestError(friendlyMessage(err))
      setTestErrorKind(err instanceof ApiError ? err.kind : null)
    } finally {
      if (aliveRef.current) setTesting(false)
    }
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSave || !tested) return
    setSaving(true)
    setSaveError(null)
    try {
      await onSessionChange(tested.url, tested.key, remember)
      toast.success(
        "Koneksi diperbarui",
        "Aplikasi kini terhubung memakai alamat dan Signature Key yang tersimpan.",
      )
    } catch (err) {
      if (aliveRef.current) setSaveError(friendlyMessage(err))
    } finally {
      if (aliveRef.current) setSaving(false)
    }
  }

  function handleResetPreferences() {
    clearLocalPreferences()
    setTheme("light")
    onSyncIntervalChange(0)
    setResetOpen(false)
    toast.success(
      "Preferensi lokal direset",
      "Tema kembali ke Terang dan sinkron otomatis ke Manual.",
    )
  }

  const testHint = testError ? connectionHint(testErrorKind) : null
  const saveHintText = !changed
    ? "Alamat, Signature Key, dan opsi simpan sama dengan koneksi aktif."
    : testedOk
      ? "Pengujian berhasil. Klik Simpan koneksi untuk menerapkan."
      : "Klik Uji koneksi terlebih dahulu. Tombol Simpan aktif setelah pengujian berhasil."

  return (
    <div>
      <PageHeader
        title="Pengaturan"
        description="Kelola koneksi basis data, interval sinkronisasi, tampilan, dan preferensi yang tersimpan di perangkat ini."
      />

      <div className="flex flex-col gap-5">
        <section aria-labelledby="settings-koneksi" className={cn(PANEL_CLASS, "p-5 sm:p-6")}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="settings-koneksi" className="text-[15px] font-semibold text-ink">
                Koneksi basis data
              </h2>
              <p className="mt-0.5 max-w-[62ch] text-xs leading-relaxed text-muted">
                Aplikasi membaca dan menulis ke Google Sheets melalui Web App Apps Script. Setiap
                permintaan ditandatangani HMAC-SHA256.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void handleSync()}
              loading={syncing}
              className="shrink-0"
            >
              {!syncing && <RefreshCw className="size-3.5" aria-hidden="true" />}
              Sinkronkan sekarang
            </Button>
          </div>

          <div className="mt-5 grid gap-x-8 gap-y-6 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            {/* Status koneksi aktif */}
            <div className="min-w-0">
              <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">
                Koneksi aktif
              </h3>
              <dl className="mt-3 rounded-xl border border-line bg-surface-2/60 px-4 py-2">
                <SettingRow label="Status koneksi">
                  {error ? (
                    <Badge tone="danger">Bermasalah</Badge>
                  ) : (
                    <Badge tone="ok">Terhubung</Badge>
                  )}
                </SettingRow>
                <SettingRow label="Alamat Web App">
                  <span className="flex items-center justify-end gap-1.5">
                    <code className="min-w-0 font-mono text-[11.5px] break-all text-ink-soft">
                      {session.url}
                    </code>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => void handleCopy()}
                      aria-label="Salin alamat Web App aktif"
                      title="Salin alamat"
                      className="shrink-0"
                    >
                      {copied ? (
                        <Check className="size-4 text-ok" aria-hidden="true" />
                      ) : (
                        <Copy className="size-3.5" aria-hidden="true" />
                      )}
                    </Button>
                  </span>
                </SettingRow>
                <SettingRow label="Signature Key">
                  <Badge tone="neutral">
                    {session.remembered ? "Tersimpan di perangkat ini" : "Hanya selama sesi ini"}
                  </Badge>
                </SettingRow>
                <SettingRow label="Sinkron terakhir">
                  <span title={formatDateTime(lastSync)}>
                    {formatDateTime(lastSync)}{" "}
                    <span className="text-muted">({relativeTime(lastSync)})</span>
                  </span>
                </SettingRow>
                <SettingRow label="Jumlah data">
                  <span className="tabular">
                    {records.length} judul aktif - {archive.length} di Data Hapus
                  </span>
                </SettingRow>
              </dl>

              {error && (
                <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-xs leading-relaxed text-danger">
                  Sinkronisasi terakhir gagal: {error}
                </p>
              )}

              <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  Signature Key tidak pernah dikirim ke pihak lain. Kunci hanya tersimpan di
                  browser perangkat ini dan dipakai untuk menandatangani permintaan ke server Apps
                  Script Anda.
                </span>
              </p>
            </div>

            {/* Form ganti koneksi */}
            <form
              onSubmit={(event) => void handleSave(event)}
              noValidate
              aria-labelledby="settings-ganti-koneksi"
              className="flex min-w-0 flex-col gap-4 rounded-xl border border-line p-4 sm:p-5"
            >
              <div>
                <h3 id="settings-ganti-koneksi" className="text-[13px] font-semibold text-ink">
                  Ubah koneksi
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  Uji koneksi wajib berhasil sebelum perubahan dapat disimpan.
                </p>
              </div>

              <Field
                label="URL Web App"
                htmlFor="settings-url"
                required
                error={urlError}
                hint={
                  urlError
                    ? undefined
                    : "Tempel URL deployment Web App yang berakhiran /exec."
                }
              >
                <Input
                  id="settings-url"
                  name="settings-url"
                  type="url"
                  value={url}
                  onChange={(event) => handleUrlChange(event.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  invalid={Boolean(urlError)}
                  aria-describedby={urlError ? "settings-url-error" : undefined}
                  className="font-mono text-[12px]"
                />
              </Field>

              <Field
                label="Signature Key"
                htmlFor="settings-key"
                required
                error={keyError}
                hint={
                  keyError
                    ? undefined
                    : "Harus sama dengan properti SIGNATURE_KEY di Apps Script."
                }
              >
                <div className="relative">
                  <Input
                    id="settings-key"
                    name="settings-key"
                    type={showKey ? "text" : "password"}
                    value={keyInput}
                    onChange={(event) => handleKeyChange(event.target.value)}
                    placeholder="Masukkan Signature Key"
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    invalid={Boolean(keyError)}
                    aria-describedby={keyError ? "settings-key-error" : undefined}
                    className="pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((value) => !value)}
                    aria-label={showKey ? "Sembunyikan Signature Key" : "Tampilkan Signature Key"}
                    aria-pressed={showKey}
                    className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    {showKey ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </Field>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="settings-remember"
                  className="flex items-start gap-2.5 text-[13px] text-ink"
                >
                  <input
                    id="settings-remember"
                    type="checkbox"
                    checked={remember}
                    onChange={(event) => handleRememberChange(event.target.checked)}
                    className="mt-0.5 size-4 shrink-0 cursor-pointer rounded border-line-strong"
                    style={{ accentColor: "var(--c-primary)" }}
                  />
                  <span className="font-medium leading-5">Simpan Signature Key di perangkat ini</span>
                </label>
                <p className="pl-6.5 text-xs leading-relaxed text-muted">
                  Kunci tetap tersimpan di browser agar tidak perlu dimasukkan lagi. Jangan
                  centang jika perangkat dipakai bersama.
                </p>
              </div>

              {testedOk && tested && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-xl bg-ok-soft px-3.5 py-3 text-[13px] leading-relaxed text-ok"
                >
                  <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="font-medium">Koneksi berhasil diuji.</p>
                    <p className="mt-0.5 text-xs opacity-90">
                      Server merespons dengan benar dan {tested.count} data bahan ajar terbaca.
                    </p>
                  </div>
                </div>
              )}

              {testError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl bg-danger-soft px-3.5 py-3 text-[13px] leading-relaxed text-danger"
                >
                  <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="font-medium break-words">Uji koneksi gagal. {testError}</p>
                    {testHint && <p className="mt-1 text-xs opacity-90">{testHint}</p>}
                  </div>
                </div>
              )}

              {saveError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl bg-danger-soft px-3.5 py-3 text-[13px] leading-relaxed text-danger"
                >
                  <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="font-medium break-words">
                      Koneksi gagal disimpan ulang. {saveError}
                    </p>
                    <p className="mt-1 text-xs opacity-90">
                      Koneksi lama tetap dipakai. Periksa kembali lalu ulangi Uji koneksi.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => void handleTest()}
                  loading={testing}
                  disabled={saving}
                  className="sm:w-auto"
                >
                  {!testing && <NetworkCheck className="size-4" aria-hidden="true" />}
                  {testing ? "Menguji koneksi..." : "Uji koneksi"}
                </Button>
                <Button
                  type="submit"
                  size="md"
                  loading={saving}
                  disabled={!canSave}
                  aria-describedby="settings-save-hint"
                  className="sm:w-auto"
                >
                  {!saving && <Save className="size-4" aria-hidden="true" />}
                  {saving ? "Menyimpan koneksi..." : "Simpan koneksi"}
                </Button>
              </div>

              <p id="settings-save-hint" className="text-xs leading-relaxed text-muted">
                {saveHintText}
              </p>
            </form>
          </div>
        </section>

        <HonorReferencePanel />

        <div className="grid gap-5 xl:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-5">
            <section aria-labelledby="settings-sinkron" className={cn(PANEL_CLASS, "p-5 sm:p-6")}>
              <h2 id="settings-sinkron" className="text-[15px] font-semibold text-ink">
                Sinkronisasi otomatis
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                Atur seberapa sering aplikasi memuat ulang data dari Google Sheets selama tab ini
                terbuka.
              </p>
              <div className="mt-4 max-w-sm">
                <Field
                  label="Interval sinkron"
                  htmlFor="settings-sync-interval"
                  hint={`Saat ini: ${INTERVAL_LABEL[syncInterval]}. Perubahan dari perangkat lain baru terlihat setelah sinkron berikutnya atau saat kamu menekan Sinkronkan.`}
                >
                  <Select
                    id="settings-sync-interval"
                    value={String(syncInterval)}
                    onChange={(event) =>
                      onSyncIntervalChange(Number(event.target.value) as SyncIntervalMinutes)
                    }
                  >
                    {SYNC_INTERVAL_OPTIONS.map((minutes) => (
                      <option key={minutes} value={String(minutes)}>
                        {INTERVAL_OPTION_LABEL[minutes]}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            </section>

            <section aria-labelledby="settings-lokal" className={cn(PANEL_CLASS, "p-5 sm:p-6")}>
              <h2 id="settings-lokal" className="text-[15px] font-semibold text-ink">
                Data lokal &amp; sesi
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                Preferensi tampilan dan interval sinkron hanya tersimpan di browser perangkat ini.
              </p>

              <div className="mt-4 flex flex-col gap-3 rounded-xl border border-line bg-surface-2/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-ink">Reset preferensi lokal</p>
                  <p className="mt-0.5 max-w-[56ch] text-xs leading-relaxed text-muted">
                    Mengembalikan tema ke Terang dan interval sinkron ke Manual. Koneksi,
                    Signature Key, dan data di Google Sheets tidak dihapus.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setResetOpen(true)}
                  className="shrink-0 self-start sm:self-auto"
                >
                  <RestartAlt className="size-3.5" aria-hidden="true" />
                  Reset preferensi
                </Button>
              </div>

              <div className="mt-3 flex flex-col gap-3 rounded-xl border border-line bg-surface-2/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-ink">Keluar dari perangkat ini</p>
                  <p className="mt-0.5 max-w-[56ch] text-xs leading-relaxed text-muted">
                    Signature Key dihapus dari perangkat ini dan kamu perlu memasukkannya lagi
                    untuk terhubung. Data di Google Sheets tidak terpengaruh.
                  </p>
                </div>
                <Button
                  variant="danger-soft"
                  size="sm"
                  onClick={onLogout}
                  className="shrink-0 self-start sm:self-auto"
                >
                  <LogOut className="size-3.5" aria-hidden="true" />
                  Keluar
                </Button>
              </div>
            </section>
          </div>

          <div className="flex min-w-0 flex-col gap-5">
            <section aria-labelledby="settings-tampilan" className={cn(PANEL_CLASS, "p-5 sm:p-6")}>
              <h2 id="settings-tampilan" className="text-[15px] font-semibold text-ink">
                Tampilan
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Pilih tema yang paling nyaman untuk matamu.
              </p>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                {THEME_OPTIONS.map((option) => {
                  const selected = theme === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setTheme(option.value)}
                      className={cn(
                        "flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-colors",
                        selected
                          ? "border-primary bg-primary-soft"
                          : "border-line hover:bg-surface-2",
                      )}
                    >
                      <span className={selected ? "text-primary" : "text-muted"}>{option.icon}</span>
                      <span>
                        <span className="block text-[13px] font-semibold text-ink">{option.label}</span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-muted">
                          {option.description}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>

            <section aria-labelledby="settings-tentang" className={cn(PANEL_CLASS, "p-5 sm:p-6")}>
              <h2 id="settings-tentang" className="text-[15px] font-semibold text-ink">
                Tentang aplikasi
              </h2>
              <p className="mt-2 max-w-[62ch] text-[13px] leading-relaxed text-pretty text-muted">
                Setiap permintaan ke Apps Script ditandatangani HMAC-SHA256 dengan timestamp dan
                nonce sekali pakai. Signature Key hanya tersimpan di perangkat ini.
              </p>
              <dl className="mt-4 rounded-xl border border-line bg-surface-2/60 px-4 py-2">
                <SettingRow label="Versi aplikasi">
                  <span className="tabular">{APP_VERSION}</span>
                </SettingRow>
                <SettingRow label="Basis data">
                  <span>Google Sheets - sheet Data Bahan Ajar</span>
                </SettingRow>
                <SettingRow label="Data terhapus">
                  <span>Sheet obselete + kolom DELETED_AT</span>
                </SettingRow>
                <SettingRow label="Tanda tangan">
                  <span className="inline-flex items-center gap-1.5">
                    <Key className="size-3.5 text-muted" aria-hidden="true" />
                    HMAC-SHA256
                  </span>
                </SettingRow>
              </dl>
            </section>
          </div>
        </div>
      </div>

      {resetOpen && (
        <ConfirmDialog
          tone="primary"
          icon={<RestartAlt className="size-5" aria-hidden="true" />}
          title="Reset preferensi lokal?"
          description={
            <>
              Tema akan dikembalikan ke <span className="font-medium text-ink">Terang</span> dan
              interval sinkron ke <span className="font-medium text-ink">Manual</span>. Koneksi,
              Signature Key, dan data di Google Sheets tidak terpengaruh.
            </>
          }
          confirmLabel="Reset preferensi"
          onConfirm={handleResetPreferences}
          onCancel={() => setResetOpen(false)}
        />
      )}
    </div>
  )
}
