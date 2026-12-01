import { LogOut } from 'lucide-react'
import { NavLink } from 'react-router-dom'

import { getModulesByGroup, moduleGroups } from '@/app/module-registry'
import { useAuth } from '@/app/providers/AuthContext'
import { Logo } from '@/components/brand/Logo'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils/cn'

export interface SidebarProps {
  className?: string
}

export function Sidebar({ className }: SidebarProps) {
  const { profile, user, signOut } = useAuth()
  const initial = (profile?.display_name || user?.email || 'L').slice(0, 1).toUpperCase()

  return (
    <aside
      className={cn(
        'border-line bg-abyss/60 sticky top-0 h-dvh w-64 shrink-0 flex-col border-r px-4 py-5 backdrop-blur-xl',
        className,
      )}
    >
      <Logo />

      <nav className="mt-8 flex-1 space-y-6 overflow-y-auto pr-1" aria-label="Primary">
        {moduleGroups.map((group) => {
          const items = getModulesByGroup(group)

          return (
            <div key={group}>
              <p className="text-faint px-3 text-[10px] font-medium tracking-[0.24em] uppercase">
                {group}
              </p>
              <ul className="mt-2 space-y-1">
                {items.map((module) => (
                  <li key={module.id}>
                    <NavLink
                      to={module.route}
                      end={module.id === 'dashboard'}
                      className={({ isActive }) =>
                        cn(
                          'group flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-colors',
                          isActive
                            ? 'border-neon-purple/25 bg-neon-purple/10 text-ink shadow-glow-purple'
                            : 'text-muted hover:text-ink border-transparent hover:bg-white/5',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <module.icon
                            className={cn(
                              'h-4 w-4 shrink-0 transition-colors',
                              isActive ? 'text-neon-cyan' : 'text-faint group-hover:text-muted',
                            )}
                            aria-hidden="true"
                          />
                          <span className="flex-1 truncate">{module.title}</span>
                          {module.status === 'planned' ? (
                            <span
                              className="bg-faint/50 h-1.5 w-1.5 rounded-full"
                              aria-label="Planned"
                            />
                          ) : null}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </nav>

      <div className="border-line mt-6 border-t pt-4">
        <div className="flex items-center gap-3">
          <div className="border-line bg-elevated text-ink grid h-9 w-9 shrink-0 place-items-center rounded-full border text-sm font-semibold">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-ink truncate text-sm font-medium">
              {profile?.display_name || 'Explorer'}
            </p>
            <p className="text-faint truncate text-xs">{user?.email}</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => void signOut()}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </aside>
  )
}
