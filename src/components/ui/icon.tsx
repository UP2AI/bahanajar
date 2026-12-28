import * as React from "react"
import { cn } from "@/lib/cn"

/**
 * Ikon Material Symbols (font variabel Google Fonts). Ukuran mengikuti kelas
 *Tailwind `size-N` yang sudah dipakai di seluruh aplikasi: `size-4` → 16px,
 * `size-4.5` → 18px, dst. (1 unit = 4px, sama seperti skala Tailwind).
 */
const SIZE_RE = /(?:^|\s)size-(\d+(?:\.\d+)?)(?=\s|$)/

export interface IconProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children"> {
  name: string
  filled?: boolean
}

export function Icon({ name, filled = false, className, style, ...props }: IconProps) {
  const match = SIZE_RE.exec(className ?? "")
  const fontSize = match ? `${Number(match[1]) * 4}px` : undefined

  return (
    <span
      {...props}
      aria-hidden={props["aria-hidden"] ?? true}
      data-icon={name}
      className={cn(
        "material-symbols-outlined inline-flex shrink-0 items-center justify-center overflow-hidden leading-none select-none",
        className,
      )}
      style={{
        ...(filled
          ? { fontVariationSettings: '"FILL" 1, "wght" 500, "GRAD" 0, "opsz" 24' }
          : null),
        ...(fontSize ? { fontSize } : null),
        ...style,
      }}
    />
  )
}

export interface SymbolProps {
  className?: string
  "aria-hidden"?: boolean | "true" | "false"
}

export type IconComponent = (props: SymbolProps) => React.ReactElement

function symbol(name: string, filled = false): IconComponent {
  function SymbolIcon({ className, ...rest }: SymbolProps) {
    return <Icon name={name} filled={filled} className={className} {...rest} />
  }
  SymbolIcon.displayName = `Icon(${name})`
  return SymbolIcon
}

/* Nama komponen dipertahankan sama dengan ikon lama agar pemakaian tetap ringkas. */
export const Archive = symbol("archive")
export const ArrowRight = symbol("arrow_forward")
export const BookOpen = symbol("menu_book")
export const Check = symbol("check")
export const ChevronDown = symbol("expand_more")
export const ChevronLeft = symbol("chevron_left")
export const ChevronRight = symbol("chevron_right")
export const CircleAlert = symbol("error")
export const CircleCheck = symbol("check_circle")
export const CirclePlus = symbol("add_circle")
export const Copy = symbol("content_copy")
export const Download = symbol("download")
export const ExternalLink = symbol("open_in_new")
export const Eye = symbol("visibility")
export const EyeOff = symbol("visibility_off")
export const FileText = symbol("description")
export const Info = symbol("info")
export const LibraryBig = symbol("library_books")
export const LoaderCircle = symbol("progress_activity")
export const Lock = symbol("lock")
export const LogOut = symbol("logout")
export const Menu = symbol("menu")
export const Monitor = symbol("desktop_windows")
export const Moon = symbol("dark_mode")
export const Pencil = symbol("edit")
export const Plus = symbol("add")
export const RefreshCw = symbol("refresh")
export const RotateCcw = symbol("restore")
export const Search = symbol("search")
export const Settings = symbol("settings")
export const ShieldCheck = symbol("verified_user")
export const Sun = symbol("light_mode")
export const Trash2 = symbol("delete")
export const TriangleAlert = symbol("warning")
export const X = symbol("close")

/* Ikon tambahan untuk halaman arsip, administrasi, dan pengaturan. */
/* Ikon untuk halaman detail/edit (tombol kembali) dan menu Tambah / impor Excel. */
export const ArrowBack = symbol("arrow_back")
export const ArrowDownward = symbol("arrow_downward")
export const ArrowUpward = symbol("arrow_upward")
export const EditNote = symbol("edit_note")
export const FolderOpen = symbol("folder_open")
export const Gavel = symbol("gavel")
export const PostAdd = symbol("post_add")
export const ReceiptLong = symbol("receipt_long")
export const TableChart = symbol("table_chart")
export const UnfoldLess = symbol("unfold_less")
export const UnfoldMore = symbol("unfold_more")
export const Upload = symbol("upload")
export const UploadFile = symbol("upload_file")

export const AdminPanelSettings = symbol("admin_panel_settings")
export const BarChart = symbol("bar_chart")
export const Group = symbol("group")
export const Print = symbol("print")
export const Construction = symbol("construction")
export const DeleteSweep = symbol("delete_sweep")
export const Event = symbol("event")
export const FilterList = symbol("filter_list")
export const FormatListBulleted = symbol("format_list_bulleted")
export const Key = symbol("key")
export const Login = symbol("login")
export const NetworkCheck = symbol("network_check")
export const Payments = symbol("payments")
export const PendingActions = symbol("pending_actions")
export const Publish = symbol("publish")
export const RestartAlt = symbol("restart_alt")
export const Save = symbol("save")
export const Schedule = symbol("schedule")
export const Sync = symbol("sync")
export const TaskAlt = symbol("task_alt")
export const Tune = symbol("tune")
export const ViewTimeline = symbol("view_timeline")
