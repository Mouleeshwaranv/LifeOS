import { ShieldCheck, Sparkles, Layers } from 'lucide-react'
import type { ReactNode } from 'react'

import { modules } from '@/app/module-registry'
import { Logo } from '@/components/brand/Logo'
import { GlassPanel } from '@/components/ui/GlassPanel'

const principles = [
  {
    icon: Layers,
    title: 'One system, twelve modules',
    description: 'Tasks, habits, goals, study, finance and focus share one data model.',
  },
  {
    icon: Sparkles,
    title: 'AI with real context',
    description: 'An assistant that can read your plans and act with your permission.',
  },
  {
    icon: ShieldCheck,
    title: 'Private by default',
    description: 'Row Level Security on every table and an opt-in AI boundary.',
  },
]

export interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
}

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div aria-hidden="true" className="aurora pointer-events-none fixed inset-0" />
      <div
        aria-hidden="true"
        className="grid-overlay pointer-events-none fixed inset-0 opacity-70"
      />

      <div className="relative mx-auto grid min-h-dvh w-full max-w-6xl items-center gap-12 px-4 py-10 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
        <section className="hidden lg:block">
          <Logo />
          <h1 className="font-display text-ink mt-12 max-w-xl text-4xl leading-[1.08] font-semibold">
            Run your life like a <span className="neon-text">system</span>, not a scramble.
          </h1>
          <p className="text-muted mt-5 max-w-lg text-base leading-relaxed">
            LIFEOS brings your tasks, habits, goals, study, money and focus into one intelligent,
            beautifully calm command center.
          </p>

          <ul className="mt-10 space-y-5">
            {principles.map((principle) => (
              <li key={principle.title} className="flex gap-4">
                <span className="border-neon-purple/25 bg-neon-purple/10 text-neon-purple mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl border">
                  <principle.icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="text-ink block text-sm font-medium">{principle.title}</span>
                  <span className="text-muted mt-1 block text-sm">{principle.description}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-12 flex flex-wrap gap-2">
            {modules.slice(0, 6).map((module) => (
              <span
                key={module.id}
                className="rounded-pill border-line text-muted border bg-white/5 px-3 py-1.5 text-xs"
              >
                {module.title}
              </span>
            ))}
            <span className="rounded-pill border-line text-muted border bg-white/5 px-3 py-1.5 text-xs">
              +6 more
            </span>
          </div>
        </section>

        <section className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>

          <GlassPanel variant="strong" padding="lg">
            <div className="space-y-2">
              <h2 className="font-display text-ink text-2xl font-semibold">{title}</h2>
              <p className="text-muted text-sm">{subtitle}</p>
            </div>
            <div className="mt-7">{children}</div>
            {footer ? <div className="border-line mt-6 border-t pt-5">{footer}</div> : null}
          </GlassPanel>

          <p className="text-faint mt-6 text-center text-xs">
            Local-first setup · Supabase Auth · Row Level Security
          </p>
        </section>
      </div>
    </div>
  )
}
