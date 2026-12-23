/** URL Web App Apps Script milik aplikasi ini (bukan rahasia). */
export const FALLBACK_API_URL =
  "https://script.google.com/macros/s/AKfycbymSdfzQj-MS1nQBQ7k8rA_tZ2kqXLERqW0oTpL42BH6gfpBSMJSl4tE_gFKkFlUrLk/exec"

export const DEFAULT_API_URL = (import.meta.env.VITE_API_URL ?? "").trim() || FALLBACK_API_URL
export const ENV_SIGNATURE_KEY = (import.meta.env.VITE_SIGNATURE_KEY ?? "").trim()

export const APP_NAME = "Monitoring Bahan Ajar"
export const APP_VERSION = "1.0.0"

/** Batas waktu satu permintaan ke Apps Script (ms). Cold start bisa lambat. */
export const REQUEST_TIMEOUT_MS = 60_000
