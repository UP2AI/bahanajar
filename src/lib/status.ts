import type { BadgeTone } from "@/components/ui/badge"

function keyOf(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ")
}

export function progressTone(value: string): BadgeTone {
  switch (keyOf(value)) {
    case "selesai":
      return "ok"
    case "proses pengerjaan":
    case "proses":
      return "warn"
    case "revisi":
    case "draft":
    case "draf":
      return "info"
    case "drop":
      return "danger"
    case "usulan baru":
    case "belum":
      return "neutral"
    default:
      return "neutral"
  }
}

export function ndTone(value: string): BadgeTone {
  switch (keyOf(value)) {
    case "kirim":
    case "tanpa honor":
      return "ok"
    case "dalam proses":
      return "warn"
    case "belum":
      return "danger"
    default:
      return "neutral"
  }
}

export type SimilarityTone = "neutral" | "warn" | "danger"

export function similarityTone(value: number, threshold: number): SimilarityTone {
  if (!Number.isFinite(value) || value < threshold) return "neutral"
  return value >= threshold * 1.75 ? "danger" : "warn"
}
