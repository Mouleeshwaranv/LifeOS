import { forwardRef, useId, type SelectHTMLAttributes } from 'react'

import { cn } from '@/lib/utils/cn'

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  hint?: string
  error?: string
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, id, label, hint, error, children, ...props },
  ref,
) {
  const generatedId = useId()
  const selectId = id ?? generatedId
  const describedBy = error ? `${selectId}-error` : hint ? `${selectId}-hint` : undefined

  return (
    <div className="space-y-2">
      <label htmlFor={selectId} className="text-muted block text-sm font-medium">
        {label}
      </label>
      <select
        ref={ref}
        id={selectId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'border-line bg-abyss/70 text-ink h-11 w-full rounded-xl border px-3.5 text-sm',
          'transition-colors outline-none',
          'hover:border-line-strong focus:border-neon-cyan/70 focus:ring-neon-cyan/20 focus:ring-2',
          'disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-danger/60 focus:border-danger/70 focus:ring-danger/20',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      {error ? (
        <p id={`${selectId}-error`} role="alert" className="text-danger text-xs">
          {error}
        </p>
      ) : hint ? (
        <p id={`${selectId}-hint`} className="text-faint text-xs">
          {hint}
        </p>
      ) : null}
    </div>
  )
})
