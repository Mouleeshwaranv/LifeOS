import { cva, type VariantProps } from 'class-variance-authority'

export const buttonVariants = cva(
  'inline-flex select-none items-center justify-center gap-2 rounded-xl font-medium transition-[transform,background-color,border-color,box-shadow,filter] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan/70 focus-visible:ring-offset-2 focus-visible:ring-offset-void disabled:pointer-events-none disabled:opacity-50 active:translate-y-px',
  {
    variants: {
      variant: {
        primary:
          'bg-gradient-to-r from-neon-violet via-neon-purple to-neon-magenta text-white shadow-glow-purple hover:brightness-110',
        secondary: 'glass-panel text-ink hover:border-line-strong hover:bg-elevated/60',
        ghost: 'text-muted hover:bg-white/5 hover:text-ink',
        outline:
          'border border-line-strong bg-transparent text-ink hover:border-neon-purple/60 hover:bg-neon-purple/10',
        danger: 'border border-danger/30 bg-danger/15 text-danger hover:bg-danger/25',
      },
      size: {
        sm: 'h-9 px-3 text-sm',
        md: 'h-11 px-5 text-sm',
        lg: 'h-12 px-6 text-base',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
)

export type ButtonVariants = VariantProps<typeof buttonVariants>
