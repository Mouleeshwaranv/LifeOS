import { forwardRef, useId, type InputHTMLAttributes } from 'react'

import { cn } from '@/lib/utils/cn'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: string
  error?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, id, label, hint, error, ...props },
  ref,
) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined

  return (
    <div className="space-y-2">
      <label htmlFor={inputId} className="text-muted block text-sm font-medium">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'border-line bg-abyss/70 text-ink placeholder:text-faint h-11 w-full rounded-xl border px-3.5 text-sm',
          'transition-colors outline-none',
          'hover:border-line-strong focus:border-neon-cyan/70 focus:ring-neon-cyan/20 focus:ring-2',
          'disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-danger/60 focus:border-danger/70 focus:ring-danger/20',
          className,
        )}
        {...props}
      />
      {error ? (
        <p id={`${inputId}-error`} role="alert" className="text-danger text-xs">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-faint text-xs">
          {hint}
        </p>
      ) : null}
    </div>
  )
})
