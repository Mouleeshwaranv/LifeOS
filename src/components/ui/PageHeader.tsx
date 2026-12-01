import type { ReactNode } from 'react'

import { cn } from '@/lib/utils/cn'

export interface PageHeaderProps {
  eyebrow?: string
  title: string
  description?: string
  actions?: ReactNode
  className?: string
}

export function PageHeader({ eyebrow, title, description, actions, className }: PageHeaderProps) {
  return (
    <header
      className={cn('flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}
    >
      <div className="min-w-0 space-y-2">
        {eyebrow ? (
          <p className="text-neon-cyan/80 text-[11px] font-medium tracking-[0.28em] uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-display text-ink text-2xl font-semibold sm:text-3xl">{title}</h1>
        {description ? <p className="text-muted max-w-2xl text-sm">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </header>
  )
}
