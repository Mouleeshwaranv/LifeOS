import { Link } from 'react-router-dom'

import { cn } from '@/lib/utils/cn'

export interface LogoProps {
  className?: string
  compact?: boolean
}

export function Logo({ className, compact = false }: LogoProps) {
  return (
    <Link
      to="/dashboard"
      className={cn(
        'group focus-visible:ring-neon-cyan/70 inline-flex items-center gap-3 rounded-xl focus-visible:ring-2 focus-visible:outline-none',
        className,
      )}
      aria-label="LIFEOS home"
    >
      <span className="border-neon-purple/30 bg-neon-purple/10 relative grid h-9 w-9 place-items-center rounded-xl border">
        <span className="bg-neon-purple/20 absolute inset-0 rounded-xl blur-md transition-opacity group-hover:opacity-100" />
        <svg viewBox="0 0 24 24" className="relative h-5 w-5" aria-hidden="true">
          <circle
            cx="12"
            cy="12"
            r="7.5"
            stroke="url(#logo-gradient)"
            strokeWidth="1.6"
            fill="none"
          />
          <circle cx="12" cy="12" r="2.6" fill="url(#logo-gradient)" />
          <path
            d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3"
            stroke="url(#logo-gradient)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="logo-gradient" x1="4" y1="4" x2="20" y2="20">
              <stop stopColor="#22d3ee" />
              <stop offset="1" stopColor="#a855f7" />
            </linearGradient>
          </defs>
        </svg>
      </span>
      {compact ? null : (
        <span className="flex flex-col leading-none">
          <span className="font-display text-ink text-base font-semibold tracking-[0.22em]">
            LIFE<span className="neon-text">OS</span>
          </span>
          <span className="text-faint mt-1 text-[10px] tracking-[0.28em] uppercase">
            Personal Life OS
          </span>
        </span>
      )}
    </Link>
  )
}
