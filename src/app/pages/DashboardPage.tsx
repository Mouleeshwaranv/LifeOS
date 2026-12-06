import { m } from 'framer-motion'
import { ArrowRight, CalendarDays, CheckCircle2, Layers, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'

import { modules, type ModuleStatus } from '@/app/module-registry'
import { useAuth } from '@/app/providers/AuthContext'
import { Badge } from '@/components/ui/Badge'
import { buttonVariants } from '@/components/ui/button-variants'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatCard } from '@/components/ui/StatCard'
import { GamificationCards } from '@/modules/gamification/components/GamificationCards'
import { XpProgressPanel } from '@/modules/gamification/components/XpProgressPanel'
import { useUserStats } from '@/modules/gamification/queries'
import { formatDate } from '@/modules/planning/date-ranges'
import { PlanningStats } from '@/modules/planning/components/PlanningStats'
import { usePlanningOverview } from '@/modules/planning/queries'
import { cadenceLabels, priorityLabels } from '@/modules/planning/types'
import { emptyPlanningSummary } from '@/modules/planning/stats'

const statusVariant: Record<ModuleStatus, 'cyan' | 'default' | 'warning' | 'success'> = {
  foundation: 'cyan',
  planned: 'default',
  'in-progress': 'warning',
  live: 'success',
}

const foundationChecks = [
  {
    title: 'Toolchain',
    detail: 'pnpm, Vite 7, React 19, TypeScript strict, ESLint and Prettier.',
  },
  {
    title: 'Design system',
    detail: 'Tailwind v4 tokens, glassmorphism panels, neon gradients and motion tokens.',
  },
  {
    title: 'Database',
    detail: 'Initial migrations, RLS policies and the new-user provisioning trigger.',
  },
  {
    title: 'Authentication',
    detail: 'Supabase session provider, route guard and sign-in / sign-up screens.',
  },
  {
    title: 'App shell',
    detail: 'React Router, typed module registry, sidebar, topbar and mobile navigation.',
  },
  {
    title: 'Quality gates',
    detail: 'Vitest, Testing Library, Playwright, CI workflow and architecture decisions.',
  },
]

const nextSteps = [
  {
    phase: 'Phase 1',
    title: 'Auth polish and onboarding',
    detail: 'Profile setup, timezone and currency, settings shell, command palette.',
  },
  {
    phase: 'Phase 2',
    title: 'Tasks, habits and the real dashboard',
    detail: 'First command RPCs, optimistic updates, XP events and live widgets.',
  },
  {
    phase: 'Phase 3',
    title: 'Goals, calendar and journal',
    detail: 'Cross-module links, recurrence, reminders and the writing experience.',
  },
]

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export function DashboardPage() {
  const { profile } = useAuth()
  const { data: planning } = usePlanningOverview()
  const userStats = useUserStats()
  const firstName = (profile?.display_name || 'Explorer').split(' ')[0]

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7">
      <PageHeader
        eyebrow="Command center"
        title={`${getGreeting()}, ${firstName}`}
        description="The foundation is in place. This dashboard will become your daily command center as each module ships."
        actions={
          <Badge variant="cyan" size="sm">
            Phase 0 · Foundation
          </Badge>
        }
      />

      <section aria-label="At a glance" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <GamificationCards
          stats={userStats.data ?? null}
          isLoading={userStats.isLoading}
          isError={userStats.isError}
        />
        <StatCard
          label="Modules"
          value={modules.length}
          hint={`${modules.length} modules, one system`}
          icon={Layers}
          accent="lime"
        />
      </section>

      <XpProgressPanel
        stats={userStats.data ?? null}
        isLoading={userStats.isLoading}
        isError={userStats.isError}
        onRetry={() => void userStats.refetch()}
      />

      <section aria-labelledby="planning-overview-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2
                id="planning-overview-heading"
                className="font-display text-ink text-lg font-semibold"
              >
                Planning overview
              </h2>
              <Badge variant="success" size="sm">
                Live
              </Badge>
            </div>
            <p className="text-muted mt-1 text-sm">Your active plans and momentum at a glance.</p>
          </div>
          <Link to="/planning" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
            Open planning
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <PlanningStats summary={planning?.summary ?? emptyPlanningSummary} />

        {planning && planning.upcoming.length > 0 ? (
          <GlassPanel padding="sm">
            <p className="text-faint text-[10px] tracking-[0.22em] uppercase">Upcoming deadlines</p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-3">
              {planning.upcoming.map((plan) => (
                <li key={plan.id}>
                  <Link
                    to="/planning"
                    className="border-line bg-void/40 hover:border-line-strong block rounded-xl border px-3 py-2.5 transition-colors"
                  >
                    <span className="text-ink block truncate text-sm font-medium">
                      {plan.title}
                    </span>
                    <span className="text-faint mt-1 flex items-center gap-1.5 text-xs">
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                      {cadenceLabels[plan.cadence]} · {priorityLabels[plan.priority]} ·{' '}
                      {formatDate(plan.due_on)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </GlassPanel>
        ) : null}
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <GlassPanel variant="strong" padding="lg" className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="bg-neon-purple/20 pointer-events-none absolute -top-24 -right-16 h-56 w-56 rounded-full blur-3xl"
          />
          <div className="relative flex items-start gap-4">
            <span className="border-neon-cyan/30 bg-neon-cyan/10 text-neon-cyan grid h-11 w-11 shrink-0 place-items-center rounded-xl border">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-ink text-lg font-semibold">Foundation verified</h2>
                <Badge variant="success" size="sm">
                  Complete
                </Badge>
              </div>
              <p className="text-muted mt-2 max-w-xl text-sm leading-relaxed">
                Phase 0 is complete: the toolchain, design language, database, auth boundary, router
                and quality gates are ready. Application modules begin in Phase 1 and 2.
              </p>
            </div>
          </div>

          <ul className="relative mt-6 grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {foundationChecks.map((check) => (
              <li key={check.title} className="flex items-start gap-3">
                <CheckCircle2 className="text-success mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-ink text-sm font-medium">{check.title}</p>
                  <p className="text-muted mt-0.5 text-xs leading-relaxed">{check.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </GlassPanel>

        <GlassPanel padding="lg">
          <h2 className="font-display text-ink text-lg font-semibold">Next up</h2>
          <p className="text-muted mt-1 text-sm">
            The build order is deliberate: data and trust first.
          </p>

          <ol className="mt-5 space-y-4">
            {nextSteps.map((step, index) => (
              <li key={step.phase} className="flex gap-3">
                <span className="border-line-strong bg-neon-purple/10 text-neon-purple grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs font-semibold">
                  {index + 1}
                </span>
                <div>
                  <p className="text-faint text-[10px] tracking-[0.2em] uppercase">{step.phase}</p>
                  <p className="text-ink mt-0.5 text-sm font-medium">{step.title}</p>
                  <p className="text-muted mt-0.5 text-xs leading-relaxed">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </GlassPanel>
      </div>

      <section aria-labelledby="modules-heading" className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 id="modules-heading" className="font-display text-ink text-lg font-semibold">
              Module roadmap
            </h2>
            <p className="text-muted mt-1 text-sm">
              Every module is registered now; implementation follows the approved phases.
            </p>
          </div>
          <Badge variant="outline" size="sm">
            {modules.length} modules
          </Badge>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {modules.map((module, index) => (
            <m.div
              key={module.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: Math.min(index * 0.03, 0.3) }}
            >
              <Link
                to={module.route}
                className="rounded-panel focus-visible:ring-neon-cyan/70 focus-visible:ring-offset-void block h-full focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                <GlassPanel
                  padding="sm"
                  className="hover:border-line-strong hover:bg-elevated/40 h-full transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="border-line text-muted grid h-9 w-9 shrink-0 place-items-center rounded-xl border bg-white/5">
                      <module.icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <Badge variant={statusVariant[module.status]} size="sm">
                      {module.status === 'foundation'
                        ? 'Foundation'
                        : module.status === 'live'
                          ? 'Live'
                          : `Phase ${module.phase}`}
                    </Badge>
                  </div>
                  <h3 className="text-ink mt-3 text-sm font-medium">{module.title}</h3>
                  <p className="text-muted mt-1 line-clamp-2 text-xs leading-relaxed">
                    {module.description}
                  </p>
                  <span className="text-neon-cyan/80 mt-3 inline-flex items-center gap-1 text-xs">
                    View module
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                </GlassPanel>
              </Link>
            </m.div>
          ))}
        </div>
      </section>
    </div>
  )
}
