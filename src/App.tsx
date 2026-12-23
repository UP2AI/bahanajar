import * as React from "react"
import { LoaderCircle } from "@/components/ui/icon"
import { BrandMark } from "@/components/BrandMark"
import { AppShell } from "@/components/layout/AppShell"
import { LoginPage } from "@/features/auth/LoginPage"
import { api, ApiError, friendlyMessage, type ApiErrorKind } from "@/lib/api"
import { DEFAULT_API_URL, ENV_SIGNATURE_KEY } from "@/lib/constants"
import { hydrateRecord } from "@/lib/normalize"
import {
  clearCredentials,
  loadCredentials,
  loadRememberedState,
  saveCredentials,
} from "@/lib/storage"
import type { BahanAjar } from "@/lib/types"
import { ChecklistProvider } from "@/store/checklist-store"
import { HonorProvider } from "@/store/honor-store"
import { RecordsProvider, type Session } from "@/store/records-store"

type AppState =
  | { status: "checking" }
  | {
      status: "login"
      url: string
      key?: string
      remember?: boolean
      error?: string | null
      errorKind?: ApiErrorKind | null
    }
  | { status: "ready"; session: Session; initialRecords: BahanAjar[] }

function getInitialState(): AppState {
  if (loadCredentials() || ENV_SIGNATURE_KEY) return { status: "checking" }
  const remembered = loadRememberedState()
  return {
    status: "login",
    url: remembered.url,
    key: remembered.key ?? undefined,
    remember: remembered.remembered,
  }
}

function SplashScreen() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-canvas px-6 text-center">
      <BrandMark className="size-12" />
      <div className="flex items-center gap-2.5 text-sm text-muted" role="status">
        <LoaderCircle className="size-4 animate-spin text-primary" aria-hidden="true" />
        Menghubungkan ke basis data...
      </div>
    </div>
  )
}

export function App() {
  const [state, setState] = React.useState<AppState>(getInitialState)
  const bootedRef = React.useRef(false)
  const aliveRef = React.useRef(true)

  const boot = React.useCallback(async () => {
    const stored = loadCredentials()
    const envKey = ENV_SIGNATURE_KEY
    const candidate: Session | null =
      stored ?? (envKey ? { url: DEFAULT_API_URL, key: envKey, remembered: false } : null)

    if (!candidate) {
      if (!aliveRef.current) return
      const remembered = loadRememberedState()
      setState({
        status: "login",
        url: remembered.url,
        key: remembered.key ?? undefined,
        remember: remembered.remembered,
      })
      return
    }

    try {
      const rows = await api.readAll({ url: candidate.url, key: candidate.key })
      if (!aliveRef.current) return
      setState({
        status: "ready",
        session: candidate,
        initialRecords: rows.map(hydrateRecord),
      })
    } catch (err) {
      if (!aliveRef.current) return
      const kind = err instanceof ApiError ? err.kind : null
      if (kind === "auth") {
        clearCredentials()
        setState({
          status: "login",
          url: candidate.url,
          error: `Sesi tersimpan tidak dapat digunakan. ${friendlyMessage(err)}`,
          errorKind: kind,
        })
      } else {
        setState({
          status: "login",
          url: candidate.url,
          key: candidate.key,
          remember: candidate.remembered,
          error: `Gagal terhubung otomatis. ${friendlyMessage(err)}`,
          errorKind: kind,
        })
      }
    }
  }, [])

  React.useEffect(() => {
    aliveRef.current = true
    if (!bootedRef.current) {
      bootedRef.current = true
      void boot()
    }
    return () => {
      aliveRef.current = false
    }
  }, [boot])

  const connect = React.useCallback(async (url: string, key: string, remember: boolean) => {
    const rows = await api.readAll({ url, key })
    saveCredentials(url, key, remember)
    setState({
      status: "ready",
      session: { url, key, remembered: remember },
      initialRecords: rows.map(hydrateRecord),
    })
  }, [])

  const handleLogout = React.useCallback(() => {
    clearCredentials()
    const remembered = loadRememberedState()
    setState({ status: "login", url: remembered.url })
  }, [])

  if (state.status === "checking") return <SplashScreen />

  if (state.status === "login") {
    return (
      <LoginPage
        initialUrl={state.url}
        initialKey={state.key}
        initialRemember={state.remember}
        initialError={state.error}
        initialErrorKind={state.errorKind}
        onConnect={connect}
      />
    )
  }

  const sessionKey = `${state.session.url}\u0000${state.session.key}\u0000${state.session.remembered ? "1" : "0"}`

  return (
    <RecordsProvider
      key={sessionKey}
      session={state.session}
      initialRecords={state.initialRecords}
    >
      <ChecklistProvider session={state.session}>
        <HonorProvider session={state.session}>
          <AppShell session={state.session} onLogout={handleLogout} onSessionChange={connect} />
        </HonorProvider>
      </ChecklistProvider>
    </RecordsProvider>
  )
}
