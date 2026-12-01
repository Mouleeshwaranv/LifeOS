import { ArrowLeft, Check } from 'lucide-react'
import { Link } from 'react-router-dom'

import type { ModuleDefinition } from '@/app/module-registry'
import { Badge } from '@/components/ui/Badge'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { PageHeader } from '@/components/ui/PageHeader'

export interface ModulePlaceholderProps {
  module: ModuleDefinition
}

export function ModulePlaceholder({ module }: ModulePlaceholderProps) {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-7">
      <PageHeader
        eyebrow={`${module.group} · Phase ${module.phase}`}
        title={module.title}
        description={module.description}
        actions={
          <Badge variant={module.status === 'foundation' ? 'cyan' : 'default'} size="sm">
            {module.status === 'foundation' ? 'Foundation ready' : 'Planned'}
          </Badge>
        }
      />

      <GlassPanel variant="strong" padding="lg" className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="bg-neon-purple/20 pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full blur-3xl"
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start">
          <span className="border-neon-purple/30 bg-neon-purple/10 text-neon-purple neon-ring grid h-14 w-14 shrink-0 place-items-center rounded-2xl border">
            <module.icon className="h-6 w-6" aria-hidden="true" />
          </span>

          <div className="min-w-0">
            <h2 className="font-display text-ink text-xl font-semibold">
              This module ships in Phase {module.phase}
            </h2>
            <p className="text-muted mt-2 max-w-2xl text-sm leading-relaxed">
              The route, navigation entry and metadata are registered. The data model, API layer and
              interface will be built in its assigned phase so the foundation stays clean.
            </p>

            <div className="mt-5">
              <p className="text-faint text-[10px] tracking-[0.22em] uppercase">
                Planned capabilities
              </p>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {module.highlights.map((highlight) => (
                  <li key={highlight} className="text-muted flex items-center gap-2 text-sm">
                    <Check className="text-neon-cyan h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {highlight}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </GlassPanel>

      <Link
        to="/dashboard"
        className="text-muted hover:text-ink focus-visible:ring-neon-cyan/70 inline-flex items-center gap-2 rounded-xl text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to dashboard
      </Link>
    </div>
  )
}
