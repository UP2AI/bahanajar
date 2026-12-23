import type { BahanAjar } from "./types"

function tidyName(value: string): string {
  return value.replace(/\s+/g, " ").trim()
}

/** Kunci pembanding nama: huruf kecil, spasi dirapikan. */
export function normalizeNameKey(value: string): string {
  return tidyName(value).toLowerCase()
}

/** Buang nama kosong & duplikat (tidak peka huruf besar/kecil), urutan dipertahankan. */
export function dedupeNames(names: readonly string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of names) {
    const name = tidyName(raw)
    if (!name) continue
    const key = name.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(name)
  }
  return out
}

/** Gabungkan daftar nama untuk ditampilkan/dicetak, dipisah koma. */
export function formatPeople(names: readonly string[]): string {
  return dedupeNames(names).join(", ")
}

/**
 * Baca daftar nama dari sel sheet Checklist:
 * - JSON array (format sekarang) → array nama;
 * - teks lama (sebelum multi-pilih) → pisah baris, atau koma bila satu baris.
 */
export function parseStoredNameList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return dedupeNames(value.map((entry) => (typeof entry === "string" ? entry : "")))
  }
  if (typeof value !== "string") return []
  const text = value.trim()
  if (!text) return []

  if (text.startsWith("[")) {
    try {
      const parsed = JSON.parse(text)
      if (Array.isArray(parsed)) {
        return dedupeNames(
          parsed.map((entry) => (typeof entry === "string" ? entry : String(entry ?? ""))),
        )
      }
    } catch {
      // bukan JSON valid → perlakukan sebagai teks biasa
    }
  }

  const lines = text
    .split(/\r?\n/)
    .map(tidyName)
    .filter(Boolean)
  if (lines.length > 1) return dedupeNames(lines)
  return dedupeNames(lines[0].split(",").map(tidyName))
}

function parsePeopleLine(line: string, known: ReadonlyMap<string, string>): string[] {
  const whole = known.get(tidyName(line).toLowerCase())
  if (whole) return [whole]

  const tokens = line.split(",").map(tidyName).filter(Boolean)
  if (tokens.length === 0) return []

  const out: string[] = []
  let index = 0
  while (index < tokens.length) {
    let matched: string | null = null
    let matchedLength = 1
    // Gabungkan beberapa token bila nama di daftar dikenal mengandung koma (mis. gelar).
    const maxSpan = Math.min(5, tokens.length - index)
    for (let span = maxSpan; span >= 2; span -= 1) {
      const candidate = tokens.slice(index, index + span).join(", ")
      const hit = known.get(candidate.toLowerCase())
      if (hit) {
        matched = hit
        matchedLength = span
        break
      }
    }
    out.push(matched ?? tokens[index])
    index += matchedLength
  }
  return out
}

/**
 * Pecah teks daftar orang dari database (mis. TIM_PENYUSUN yang berisi
 * "Nama A, Nama B" atau dipisah baris baru) menjadi array nama.
 * `knownNames` membantu menjaga nama yang mengandung koma tetap utuh.
 */
export function parsePeopleText(raw: string, knownNames: readonly string[] = []): string[] {
  const text = raw.replace(/\r/g, "").trim()
  if (!text) return []

  const known = new Map<string, string>()
  for (const name of knownNames) {
    const tidy = tidyName(name)
    if (tidy) known.set(tidy.toLowerCase(), tidy)
  }

  const whole = known.get(tidyName(text).toLowerCase())
  if (whole) return [whole]

  const lines = text
    .split("\n")
    .map(tidyName)
    .filter(Boolean)
  const out: string[] = []
  for (const line of lines) out.push(...parsePeopleLine(line, known))
  return dedupeNames(out)
}

/**
 * Daftar nama tim untuk satu bahan ajar: diambil dari kolom TIM_PENYUSUN
 * pada record Bahan Ajar yang dipilih (bukan dari seluruh tim bahan ajar lain).
 */
export function recordTeamNames(record: BahanAjar): string[] {
  return parsePeopleText(record.TIM_PENYUSUN)
}
