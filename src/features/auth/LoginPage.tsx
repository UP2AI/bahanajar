import * as React from "react"
import { ArrowRight, ChevronDown, CircleAlert, Eye, EyeOff } from "@/components/ui/icon"
import { Button } from "@/components/ui/button"
import { Field, Input } from "@/components/ui/form-controls"
import { ApiError, connectionHint, friendlyMessage, normalizeApiUrl } from "@/lib/api"
import { cn } from "@/lib/cn"
import { APP_NAME, APP_VERSION } from "@/lib/constants"

interface LoginPageProps {
  initialUrl: string
  initialKey?: string
  initialRemember?: boolean
  initialError?: string | null
  initialErrorKind?: string | null
  onConnect: (url: string, key: string, remember: boolean) => Promise<void>
}

interface FormErrors {
  url?: string
  key?: string
}

export function LoginPage({
  initialUrl,
  initialKey,
  initialRemember = true,
  initialError = null,
  initialErrorKind = null,
  onConnect,
}: LoginPageProps) {
  const [url, setUrl] = React.useState(initialUrl)
  const [key, setKey] = React.useState(initialKey ?? "")
  const [remember, setRemember] = React.useState(initialRemember)
  const [showKey, setShowKey] = React.useState(false)
  const [showServer, setShowServer] = React.useState(initialErrorKind === "server")
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(initialError)
  const [errorKind, setErrorKind] = React.useState<string | null>(initialErrorKind)
  const [fieldErrors, setFieldErrors] = React.useState<FormErrors>({})

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const nextErrors: FormErrors = {}
    if (!key.trim()) nextErrors.key = "Signature Key wajib diisi."
    let validUrl = url
    try {
      validUrl = normalizeApiUrl(url)
    } catch (err) {
      nextErrors.url = friendlyMessage(err)
      setShowServer(true)
    }
    setFieldErrors(nextErrors)
    if (nextErrors.key || nextErrors.url) return

    setBusy(true)
    setError(null)
    setErrorKind(null)
    try {
      await onConnect(validUrl, key.trim(), remember)
    } catch (err) {
      setError(friendlyMessage(err))
      setErrorKind(err instanceof ApiError ? err.kind : null)
      if (err instanceof ApiError && /Web App|https?:|alamat/i.test(err.message)) setShowServer(true)
    } finally {
      setBusy(false)
    }
  }

  const hint = connectionHint(errorKind)

  return (
    <div className="grid min-h-dvh grid-cols-1 grid-rows-[auto_1fr] bg-surface lg:grid-cols-12 lg:grid-rows-1">
      {/* Kolom editorial kiri: ilustrasi lengkungan arsitektural */}
      <aside className="relative overflow-hidden border-b border-line bg-surface-2 lg:col-span-6 lg:border-r lg:border-b-0">
        <img
          src="./login-hero.webp"
          alt="Ilustrasi lengkungan arsitektural"
          className="block h-80 w-full object-cover object-[15%_50%] lg:absolute lg:inset-0 lg:h-full"
        />
        <div
          className="edge-blur-top pointer-events-none absolute inset-x-0 top-0 h-24 sm:h-40 lg:h-64"
          aria-hidden="true"
        />
        <div
          className="edge-blur-bottom pointer-events-none absolute inset-x-0 bottom-0 h-24 sm:h-40 lg:h-64"
          aria-hidden="true"
        />
      </aside>

      {/* Kolom autentikasi kanan */}
      <main className="flex flex-col justify-between gap-8 bg-surface p-6 sm:p-8 lg:col-span-6 lg:p-12">
        <div className="flex flex-1 items-center justify-center py-2">
          <section className="flex w-full max-w-sm flex-col gap-6" aria-labelledby="login-heading">
            <h1
              id="login-heading"
              className="font-display text-[1.5rem] leading-8 font-bold tracking-[-0.02em] text-ink"
            >
              Masuk
            </h1>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl bg-danger-soft px-3.5 py-3 text-[13px] leading-relaxed text-danger"
              >
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-medium break-words">{error}</p>
                  {hint && <p className="mt-1 text-xs opacity-90">{hint}</p>}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              <Field label="Kata sandi" htmlFor="login-key" error={fieldErrors.key}>
                <div className="relative [&_input]:bg-canvas [&_input]:pr-11 [&_input]:pl-4">
                  <Input
                    id="login-key"
                    name="signature-key"
                    type={showKey ? "text" : "password"}
                    value={key}
                    onChange={(event) => {
                      setKey(event.target.value)
                      if (fieldErrors.key) setFieldErrors((prev) => ({ ...prev, key: undefined }))
                    }}
                    placeholder="Masukkan kata sandi..."
                    autoComplete="current-password"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    autoFocus
                    invalid={Boolean(fieldErrors.key)}
                    aria-describedby={fieldErrors.key ? "login-key-error" : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((value) => !value)}
                    aria-label={showKey ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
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

              <label
                htmlFor="login-remember"
                className="flex cursor-pointer items-center gap-2 text-[13px] text-ink"
              >
                <input
                  id="login-remember"
                  type="checkbox"
                  checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                  className="size-4 shrink-0 cursor-pointer rounded border-line-strong"
                  style={{ accentColor: "var(--c-primary)" }}
                />
                <span className="font-medium leading-5">Tetap masuk di perangkat ini</span>
              </label>

              <Button type="submit" size="md" loading={busy} className="w-full">
                {busy ? "Menghubungkan..." : "Masuk"}
                {!busy && <ArrowRight className="size-4" aria-hidden="true" />}
              </Button>

              <div className="flex flex-col gap-2 border-t border-line pt-2">
                <button
                  type="button"
                  onClick={() => setShowServer((value) => !value)}
                  aria-expanded={showServer}
                  aria-controls="login-server-panel"
                  className="flex w-full items-center justify-between py-1 text-left text-[13px] font-medium text-ink-soft transition-colors hover:text-ink"
                >
                  <span>Alamat server</span>
                  <ChevronDown
                    className={cn("size-4 text-muted transition-transform", showServer && "rotate-180")}
                    aria-hidden="true"
                  />
                </button>
                {showServer && (
                  <div id="login-server-panel" className="mt-1.5">
                    <Field label="URL Web App" htmlFor="login-url" error={fieldErrors.url}>
                      <div className="[&_input]:bg-canvas [&_input]:text-xs">
                        <Input
                          id="login-url"
                          name="api-url"
                          type="url"
                          value={url}
                          onChange={(event) => {
                            setUrl(event.target.value)
                            if (fieldErrors.url) setFieldErrors((prev) => ({ ...prev, url: undefined }))
                          }}
                          placeholder="https://script.google.com/macros/s/.../exec"
                          autoComplete="off"
                          autoCapitalize="off"
                          spellCheck={false}
                          invalid={Boolean(fieldErrors.url)}
                          aria-describedby={fieldErrors.url ? "login-url-error" : undefined}
                          className="font-mono"
                        />
                      </div>
                    </Field>
                    <p className="mt-2 text-xs leading-relaxed text-muted">
                      Gunakan URL deployment Web App yang berakhiran{" "}
                      <span className="font-mono">/exec</span>, bukan URL library atau editor.
                    </p>
                  </div>
                )}
              </div>
            </form>
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
          <span>
            {APP_NAME} - v{APP_VERSION}
          </span>
        </footer>
      </main>
    </div>
  )
}
