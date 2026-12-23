import { cn } from "@/lib/cn"

/** Monogram buku dengan punggung buku berjajar (identitas visual aplikasi). */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-9 shrink-0", className)} aria-hidden="true">
      <rect width="64" height="64" rx="15" fill="#0b5cd6" />
      <rect x="15" y="18" width="6" height="29" rx="2" fill="#d0a352" />
      <rect x="24" y="14" width="6" height="33" rx="2" fill="#f3f7fd" />
      <rect x="33" y="20" width="6" height="27" rx="2" fill="#9ec9ff" />
      <rect x="42" y="16" width="6" height="31" rx="2" fill="#f3f7fd" opacity="0.9" />
      <rect x="13" y="49" width="38" height="3.2" rx="1.6" fill="#d0a352" />
    </svg>
  )
}
