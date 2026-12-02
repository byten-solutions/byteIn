import * as React from "react"
import { AlertCircle } from "lucide-react"
import { cn } from "@/lib/utils"

export interface FieldErrorProps {
  message?: string | null
  id?: string
  className?: string
}

export function FieldError({ message, id, className }: FieldErrorProps) {
  if (!message) return null
  return (
    <p
      id={id}
      role="alert"
      className={cn("text-[11px] font-medium text-destructive mt-1 leading-snug", className)}
    >
      {message}
    </p>
  )
}

export interface FormErrorBannerProps {
  message?: string | null
  className?: string
}

export function FormErrorBanner({ message, className }: FormErrorBannerProps) {
  if (!message) return null
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs font-medium text-destructive",
        className
      )}
    >
      <AlertCircle className="size-4 shrink-0 mt-0.5" />
      <span>{message}</span>
    </div>
  )
}
