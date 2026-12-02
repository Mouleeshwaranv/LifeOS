import { cn } from '@/lib/utils/cn'

export interface ProgressBarProps {
  value: number
  label?: string
  className?: string
}

export function ProgressBar({ value, label = 'Progress', className }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)))

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      className={cn(
        'border-line bg-void/70 rounded-pill h-2 w-full overflow-hidden border',
        className,
      )}
    >
      <div
        className="from-neon-cyan via-neon-purple to-neon-magenta rounded-pill h-full bg-gradient-to-r transition-[width] duration-500"
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}
