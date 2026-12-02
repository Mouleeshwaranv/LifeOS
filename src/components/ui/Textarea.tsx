import { forwardRef, useId, type TextareaHTMLAttributes } from 'react'

import { cn } from '@/lib/utils/cn'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string
  hint?: string
  error?: string
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, id, label, hint, error, rows = 3, ...props },
  ref,
) {
  const generatedId = useId()
  const textareaId = id ?? generatedId
  const describedBy = error ? `${textareaId}-error` : hint ? `${textareaId}-hint` : undefined

  return (
    <div className="space-y-2">
      <label htmlFor={textareaId} className="text-muted block text-sm font-medium">
        {label}
      </label>
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'border-line bg-abyss/70 text-ink placeholder:text-faint w-full resize-y rounded-xl border px-3.5 py-2.5 text-sm',
          'transition-colors outline-none',
          'hover:border-line-strong focus:border-neon-cyan/70 focus:ring-neon-cyan/20 focus:ring-2',
          'disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-danger/60 focus:border-danger/70 focus:ring-danger/20',
          className,
        )}
        {...props}
      />
      {error ? (
        <p id={`${textareaId}-error`} role="alert" className="text-danger text-xs">
          {error}
        </p>
      ) : hint ? (
        <p id={`${textareaId}-hint`} className="text-faint text-xs">
          {hint}
        </p>
      ) : null}
    </div>
  )
})
