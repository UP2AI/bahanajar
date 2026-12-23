const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
})

const numberFormatter0 = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 })
const numberFormatter1 = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 })

export function formatRupiah(value: number): string {
  if (!Number.isFinite(value)) return "Rp 0"
  return rupiahFormatter.format(Math.round(value)).replace(/\u00a0/g, " ")
}

/** Format ringkas untuk angka besar: Rp 1,25 miliar / Rp 350 juta / Rp 2,5 ribu. */
export function formatRupiahCompact(value: number): string {
  if (!Number.isFinite(value) || value === 0) return "Rp 0"
  const abs = Math.abs(value)
  const sign = value < 0 ? "-" : ""
  if (abs >= 1_000_000_000_000) {
    return `${sign}Rp ${numberFormatter1.format(abs / 1_000_000_000_000)} triliun`
  }
  if (abs >= 1_000_000_000) {
    return `${sign}Rp ${numberFormatter1.format(abs / 1_000_000_000)} miliar`
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp ${numberFormatter1.format(abs / 1_000_000)} juta`
  }
  if (abs >= 10_000) {
    return `${sign}Rp ${numberFormatter1.format(abs / 1_000)} ribu`
  }
  return formatRupiah(value)
}

export function formatNumber(value: number, decimals: 0 | 1 = 0): string {
  if (!Number.isFinite(value)) return "0"
  return decimals === 1 ? numberFormatter1.format(value) : numberFormatter0.format(value)
}

export function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return "0%"
  const rounded = Math.round(value * 10) / 10
  const isInt = Number.isInteger(rounded)
  return `${formatNumber(rounded, isInt ? 0 : 1)}%`
}

const dateShort = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
})

const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

const timeFormatter = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
})

function toDate(value: string | number | undefined | null): Date | null {
  if (value === null || value === undefined || value === "") return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

export function formatDate(value: string | number | undefined | null): string {
  const d = toDate(value)
  return d ? dateShort.format(d) : "—"
}

export function formatDateTime(value: string | number | undefined | null): string {
  const d = toDate(value)
  if (!d) return "—"
  return dateTimeFormatter.format(d).replace(/\./g, ":")
}

export function formatTime(value: number | string | undefined | null): string {
  if (value === null || value === undefined || value === "") return "—"
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? "—" : timeFormatter.format(d).replace(/\./g, ":")
}

export function relativeTime(value: string | number | undefined | null, now = Date.now()): string {
  if (value === null || value === undefined || value === "") return "—"
  const time = new Date(value).getTime()
  if (Number.isNaN(time)) return "—"
  const diff = now - time
  if (diff < 0) return formatDate(new Date(time).toISOString())
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return "baru saja"
  if (mins < 60) return `${mins} menit lalu`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} jam lalu`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} hari lalu`
  return formatDate(new Date(time).toISOString())
}

/** Hanya angka dari sebuah string (untuk input rupiah). */
export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "").slice(0, 15)
}
