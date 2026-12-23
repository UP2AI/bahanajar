const STOPWORDS = new Set([
  "dan",
  "atau",
  "yang",
  "untuk",
  "pada",
  "dalam",
  "dengan",
  "di",
  "ke",
  "dari",
  "the",
  "of",
  "and",
  "a",
  "an",
  "to",
  "in",
  "for",
])

export function normalizeTitle(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function wordsOf(text: string): string[] {
  return normalizeTitle(text)
    .split(" ")
    .filter((word) => word.length > 1 && !STOPWORDS.has(word))
}

function bigramsOf(word: string): string[] {
  const out: string[] = []
  const padded = ` ${word} `
  for (let i = 0; i < padded.length - 1; i += 1) out.push(padded.slice(i, i + 2))
  return out
}

function jaccard<T>(a: Set<T>, b: Set<T>): number {
  if (a.size === 0 && b.size === 0) return 1
  let shared = 0
  for (const item of a) if (b.has(item)) shared += 1
  return shared / (a.size + b.size - shared)
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i]
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost)
    }
    prev = cur
  }
  return prev[b.length]
}

interface Fingerprint {
  words: Set<string>
  bigrams: Set<string>
  joined: string
}

const fingerprintCache = new Map<string, Fingerprint>()

function fingerprint(text: string): Fingerprint {
  const hit = fingerprintCache.get(text)
  if (hit) return hit
  const words = wordsOf(text)
  const fp: Fingerprint = {
    words: new Set(words),
    bigrams: new Set(words.flatMap(bigramsOf)),
    joined: words.join(" "),
  }
  if (fingerprintCache.size > 4000) fingerprintCache.clear()
  fingerprintCache.set(text, fp)
  return fp
}

/** 40% word Jaccard + 30% bigram Jaccard + 30% Levenshtein (0–100). */
export function similarityScore(a: string, b: string): number {
  if (!a.trim() || !b.trim()) return 0
  const fa = fingerprint(a)
  const fb = fingerprint(b)
  if (!fa.joined || !fb.joined) return 0
  const wordScore = jaccard(fa.words, fb.words)
  const bigramScore = jaccard(fa.bigrams, fb.bigrams)
  const maxLen = Math.max(fa.joined.length, fb.joined.length)
  const levScore = maxLen === 0 ? 1 : 1 - levenshtein(fa.joined, fb.joined) / maxLen
  return Math.max(0, Math.min(100, Math.round((wordScore * 0.4 + bigramScore * 0.3 + levScore * 0.3) * 100)))
}

export interface TitleEntry {
  id: string
  title: string
}

export interface SimilarityMatch {
  score: number
  entry: TitleEntry
}

/** Judul paling mirip di antara kandidat (di luar record yang sedang diedit). */
export function bestMatch(title: string, entries: TitleEntry[]): SimilarityMatch | null {
  if (normalizeTitle(title).length < 4) return null
  let best: SimilarityMatch | null = null
  for (const entry of entries) {
    if (!entry.title.trim()) continue
    const score = similarityScore(title, entry.title)
    if (!best || score > best.score) best = { score, entry }
  }
  return best
}

export function topMatches(title: string, entries: TitleEntry[], limit = 3): SimilarityMatch[] {
  if (normalizeTitle(title).length < 4) return []
  return entries
    .map((entry) => ({ entry, score: similarityScore(title, entry.title) }))
    .filter((match) => match.score >= 20)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}
