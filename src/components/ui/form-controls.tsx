import * as React from "react"
import { ChevronDown, CircleAlert } from "@/components/ui/icon"
import { cn } from "@/lib/cn"

export const inputBaseClass =
  "w-full rounded-lg border bg-surface text-sm text-ink placeholder:text-muted/70 transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-muted"

function stateClass(invalid?: boolean): string {
  return invalid
    ? "border-danger focus:border-danger focus:ring-danger/20"
    : "border-line-strong focus:border-primary focus:ring-primary/20"
}

export interface InputProps extends React.ComponentProps<"input"> {
  invalid?: boolean
}

export function Input({ invalid, className, ...props }: InputProps) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(inputBaseClass, "h-10 px-3", stateClass(invalid), className)}
      {...props}
    />
  )
}

export interface TextareaProps extends React.ComponentProps<"textarea"> {
  invalid?: boolean
}

export function Textarea({ invalid, className, rows = 3, ...props }: TextareaProps) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      rows={rows}
      className={cn(inputBaseClass, "min-h-[88px] resize-y px-3 py-2.5 leading-relaxed", stateClass(invalid), className)}
      {...props}
    />
  )
}

export interface SelectProps extends React.ComponentProps<"select"> {
  invalid?: boolean
  wrapperClassName?: string
}

export function Select({ invalid, className, wrapperClassName, children, ...props }: SelectProps) {
  return (
    <div className={cn("relative", wrapperClassName)}>
      <select
        aria-invalid={invalid || undefined}
        className={cn(
          inputBaseClass,
          "h-10 cursor-pointer appearance-none truncate py-0 pr-9 pl-3",
          stateClass(invalid),
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted"
        aria-hidden="true"
      />
    </div>
  )
}

export interface FieldProps {
  label: string
  htmlFor: string
  required?: boolean
  hint?: React.ReactNode
  error?: string | null
  className?: string
  children: React.ReactNode
}

export function Field({ label, htmlFor, required, hint, error, className, children }: FieldProps) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-[13px] leading-5 font-medium text-ink">
        {label}
        {required && (
          <span className="ml-0.5 text-danger" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="flex items-start gap-1 text-xs leading-relaxed text-danger">
          <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="text-xs leading-relaxed text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
