import { REQUEST_TIMEOUT_MS } from "./constants"

export type ApiErrorKind =
  | "auth"
  | "clock"
  | "network"
  | "timeout"
  | "parse"
  | "server"
  | "unknown"

export class ApiError extends Error {
  readonly kind: ApiErrorKind

  constructor(message: string, kind: ApiErrorKind = "unknown") {
    super(message)
    this.name = "ApiError"
    this.kind = kind
  }
}

export interface ApiConfig {
  url: string
  key: string
}

interface ApiResponse {
  success?: boolean
  data?: unknown
  error?: string
  message?: string
}

type GetAction =
  | "readAll"
  | "readObsolete"
  | "read"
  | "readChecklists"
  | "readHonors"
  | "readHonorReference"
type PostAction =
  | "create"
  | "update"
  | "delete"
  | "restore"
  | "createChecklist"
  | "updateChecklist"
  | "deleteChecklist"
  | "createHonor"
  | "updateHonor"
  | "deleteHonor"
  | "saveHonorReference"

export function friendlyMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error && error.message) return error.message
  return "Terjadi kesalahan yang tidak diketahui."
}

/** Saran perbaikan untuk kegagalan koneksi/kredensial yang umum. */
export function connectionHint(kind: string | null | undefined): string | null {
  switch (kind) {
    case "auth":
      return "Buka Apps Script > Project Settings > Script Properties, lalu samakan nilai SIGNATURE_KEY."
    case "clock":
      return "Aktifkan pengaturan waktu otomatis (sinkronisasi NTP) di perangkat, lalu muat ulang halaman ini."
    case "parse":
      return 'Pastikan deployment bertipe Web App, dijalankan sebagai Anda, dan diakses oleh "Anyone".'
    default:
      return null
  }
}

/** Validasi URL Web App Apps Script: http(s) dan berakhiran /exec. */
export function normalizeApiUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) {
    throw new ApiError("Alamat Web App belum diisi.", "server")
  }
  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    throw new ApiError(
      "Alamat Web App tidak valid. Salin URL deployment yang berakhiran /exec dari Apps Script.",
      "server",
    )
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new ApiError("Alamat Web App harus diawali https:// atau http://.", "server")
  }
  if (!parsed.pathname.replace(/\/+$/, "").endsWith("/exec")) {
    throw new ApiError(
      "URL harus berupa URL Web App yang berakhiran /exec (bukan URL library atau editor).",
      "server",
    )
  }
  return trimmed
}

function randomNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
}

async function hmacHex(message: string, key: string): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new ApiError(
      "Browser ini tidak mendukung enkripsi Web Crypto. Buka aplikasi melalui https:// atau localhost.",
      "server",
    )
  }
  const encoder = new TextEncoder()
  try {
    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      encoder.encode(key),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    )
    const signature = await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(message))
    return Array.from(new Uint8Array(signature), (b) => b.toString(16).padStart(2, "0")).join("")
  } catch {
    throw new ApiError("Gagal membuat tanda tangan permintaan (HMAC).", "unknown")
  }
}

function translateServerError(raw: string): ApiError {
  const message = raw.replace(/^Error:\s*/i, "").trim()
  if (/SIGNATURE_KEY tidak terkonfigurasi/i.test(message)) {
    return new ApiError(
      "Server belum siap: SIGNATURE_KEY belum diisi di Script Properties Apps Script.",
      "server",
    )
  }
  if (/tanda tangan|signature/i.test(message)) {
    return new ApiError(
      "Kata sandi (Signature Key) tidak cocok dengan server. Periksa kembali kuncinya.",
      "auth",
    )
  }
  if (/kadaluwarsa|timestamp/i.test(message)) {
    return new ApiError(
      "Jam perangkat tidak sinkron dengan server (selisih lebih dari 60 detik). Sinkronkan waktu perangkat lalu coba lagi.",
      "clock",
    )
  }
  if (/replay|nonce/i.test(message)) {
    return new ApiError(
      "Permintaan terdeteksi ganda oleh server. Tutup lalu buka kembali halaman ini, kemudian coba lagi.",
      "server",
    )
  }
  if (/record not found/i.test(message)) {
    return new ApiError(
      "Data tidak ditemukan di server. Mungkin sudah diubah dari perangkat lain — sinkronkan data lalu coba lagi.",
      "server",
    )
  }
  if (/obsolete sheet not found/i.test(message)) {
    return new ApiError("Sheet arsip (obselete) tidak ditemukan di spreadsheet.", "server")
  }
  if (/invalid action/i.test(message)) {
    return new ApiError(
      "Aksi tidak dikenali oleh server Apps Script. Pastikan backend sudah diperbarui ke versi terbaru (Deploy > New version), lalu coba lagi.",
      "server",
    )
  }
  if (/JSON/i.test(message)) {
    return new ApiError("Server mengirim data yang tidak dapat dibaca.", "parse")
  }
  return new ApiError(message || "Permintaan ditolak oleh server.", "server")
}

function rawErrorMessage(parsed: ApiResponse): string {
  if (typeof parsed.error === "string" && parsed.error.trim()) return parsed.error
  if (typeof parsed.message === "string" && parsed.message.trim()) return parsed.message
  return ""
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      redirect: "follow",
      cache: "no-store",
    })
  } catch {
    if (controller.signal.aborted) {
      throw new ApiError(
        "Server tidak merespons dalam 60 detik. Coba lagi beberapa saat lagi.",
        "timeout",
      )
    }
    throw new ApiError(
      "Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi.",
      "network",
    )
  } finally {
    window.clearTimeout(timer)
  }
}

async function readJson(response: Response): Promise<ApiResponse> {
  if (!response.ok) {
    throw new ApiError(`Server menolak permintaan (HTTP ${response.status}).`, "server")
  }
  const text = await response.text()
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new ApiError(
      'Respons server bukan JSON. Pastikan Web App di-deploy dengan akses "Anyone" dan URL berakhiran /exec.',
      "parse",
    )
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new ApiError("Respons server tidak sesuai format.", "parse")
  }
  const result = parsed as ApiResponse
  if (result.success !== true) {
    throw translateServerError(rawErrorMessage(result))
  }
  return result
}

async function signedGet(
  config: ApiConfig,
  action: GetAction,
  id?: string,
): Promise<ApiResponse> {
  const base = normalizeApiUrl(config.url)
  const timestamp = Date.now().toString()
  const nonce = randomNonce()
  const parts = [action, timestamp, nonce]
  if (action === "read") parts.push(id ?? "")
  const signature = await hmacHex(parts.join("|"), config.key)
  const params = new URLSearchParams({ action, timestamp, nonce, signature })
  if (action === "read") params.set("id", id ?? "")
  const response = await fetchWithTimeout(`${base}?${params.toString()}`, { method: "GET" })
  return readJson(response)
}

async function signedPost(
  config: ApiConfig,
  action: PostAction,
  id?: string,
  record?: unknown,
): Promise<ApiResponse> {
  const base = normalizeApiUrl(config.url)
  const timestamp = Date.now().toString()
  const nonce = randomNonce()
  const parts = [action, timestamp, nonce]

  let idPart: string | undefined
  if (
    action === "update" ||
    action === "delete" ||
    action === "restore" ||
    action === "updateChecklist" ||
    action === "deleteChecklist" ||
    action === "updateHonor" ||
    action === "deleteHonor"
  ) {
    idPart = id ?? ""
    parts.push(idPart)
  }

  let recordJson: string | undefined
  if (
    action === "create" ||
    action === "update" ||
    action === "createChecklist" ||
    action === "updateChecklist" ||
    action === "createHonor" ||
    action === "updateHonor" ||
    action === "saveHonorReference"
  ) {
    recordJson = JSON.stringify(record)
    // Signature dihitung dari string record yang sama persis dengan yang dikirim.
    parts.push(recordJson)
  }

  const signature = await hmacHex(parts.join("|"), config.key)

  let body = `{"action":${JSON.stringify(action)},"timestamp":${JSON.stringify(timestamp)},"nonce":${JSON.stringify(nonce)}`
  if (idPart !== undefined) body += `,"id":${JSON.stringify(idPart)}`
  if (recordJson !== undefined) body += `,"record":${recordJson}`
  body += `,"signature":${JSON.stringify(signature)}}`

  const response = await fetchWithTimeout(base, {
    method: "POST",
    // text/plain menghindari preflight CORS yang tidak didukung Apps Script.
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body,
  })
  return readJson(response)
}

function asArray(result: ApiResponse): unknown[] {
  if (!Array.isArray(result.data)) {
    throw new ApiError("Server tidak mengembalikan daftar data.", "parse")
  }
  return result.data
}

function asRecord(result: ApiResponse): unknown {
  if (result.data === null || result.data === undefined || typeof result.data !== "object") {
    throw new ApiError("Server tidak mengembalikan data yang tersimpan.", "parse")
  }
  return result.data
}

export const api = {
  async readAll(config: ApiConfig): Promise<unknown[]> {
    return asArray(await signedGet(config, "readAll"))
  },

  async readObsolete(config: ApiConfig): Promise<unknown[]> {
    return asArray(await signedGet(config, "readObsolete"))
  },

  async read(config: ApiConfig, id: string): Promise<unknown> {
    return asRecord(await signedGet(config, "read", id))
  },

  async create(config: ApiConfig, record: unknown): Promise<unknown> {
    return asRecord(await signedPost(config, "create", undefined, record))
  },

  async update(config: ApiConfig, id: string, record: unknown): Promise<unknown> {
    return asRecord(await signedPost(config, "update", id, record))
  },

  async remove(config: ApiConfig, id: string): Promise<string> {
    const result = await signedPost(config, "delete", id)
    return result.message || "Data dihapus dan dipindahkan ke arsip."
  },

  async restore(config: ApiConfig, id: string): Promise<string> {
    const result = await signedPost(config, "restore", id)
    return result.message || "Data dipulihkan ke database utama."
  },

  async readChecklists(config: ApiConfig): Promise<unknown[]> {
    return asArray(await signedGet(config, "readChecklists"))
  },

  async createChecklist(config: ApiConfig, record: unknown): Promise<unknown> {
    return asRecord(await signedPost(config, "createChecklist", undefined, record))
  },

  async updateChecklist(config: ApiConfig, id: string, record: unknown): Promise<unknown> {
    return asRecord(await signedPost(config, "updateChecklist", id, record))
  },

  async removeChecklist(config: ApiConfig, id: string): Promise<string> {
    const result = await signedPost(config, "deleteChecklist", id)
    return result.message || "Checklist berhasil dihapus."
  },

  async readHonors(config: ApiConfig): Promise<unknown[]> {
    return asArray(await signedGet(config, "readHonors"))
  },

  async createHonor(config: ApiConfig, record: unknown): Promise<unknown> {
    return asRecord(await signedPost(config, "createHonor", undefined, record))
  },

  async updateHonor(config: ApiConfig, id: string, record: unknown): Promise<unknown> {
    return asRecord(await signedPost(config, "updateHonor", id, record))
  },

  async removeHonor(config: ApiConfig, id: string): Promise<string> {
    const result = await signedPost(config, "deleteHonor", id)
    return result.message || "Daftar honor berhasil dihapus."
  },

  async readHonorReference(config: ApiConfig): Promise<unknown> {
    return asRecord(await signedGet(config, "readHonorReference"))
  },

  async saveHonorReference(config: ApiConfig, record: unknown): Promise<unknown> {
    return asRecord(await signedPost(config, "saveHonorReference", undefined, record))
  },
}
