import type { HTMLAttributes } from 'react'

import { cn } from '@/lib/utils/cn'

type PanelVariant = 'default' | 'strong' | 'subtle'
type PanelGlow = 'none' | 'purple' | 'cyan'
type PanelPadding = 'none' | 'sm' | 'md' | 'lg'

const variantClass: Record<PanelVariant, string> = {
  default: 'glass-panel',
  strong: 'glass-panel-strong',
  subtle: 'glass-panel-subtle',
}

const glowClass: Record<PanelGlow, string> = {
  none: '',
  purple: 'shadow-glow-purple',
  cyan: 'shadow-glow-cyan',
}

const paddingClass: Record<PanelPadding, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
}

export interface GlassPanelProps extends HTMLAttributes<HTMLDivElement> {
  variant?: PanelVariant
  glow?: PanelGlow
  padding?: PanelPadding
}

export function GlassPanel({
  className,
  variant = 'default',
  glow = 'none',
  padding = 'md',
  ...props
}: GlassPanelProps) {
  return (
    <div
      className={cn(
        'rounded-panel',
        variantClass[variant],
        glowClass[glow],
        paddingClass[padding],
        className,
      )}
      {...props}
    />
  )
}
