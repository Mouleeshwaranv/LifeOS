import { AnimatePresence, m } from 'framer-motion'
import { LayoutGrid, LogOut, X } from 'lucide-react'
import { useEffect } from 'react'
import { NavLink, useLocation } from 'react-router-dom'

import { getModulesByGroup, moduleGroups, primaryModules } from '@/app/module-registry'
import { useAuth } from '@/app/providers/AuthContext'
import { Logo } from '@/components/brand/Logo'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils/cn'
import { useShellStore } from '@/stores/shell-store'

export function MobileNav() {
  const location = useLocation()
  const { signOut } = useAuth()
  const isOpen = useShellStore((state) => state.mobileNavOpen)
  const setOpen = useShellStore((state) => state.setMobileNavOpen)
  const toggle = useShellStore((state) => state.toggleMobileNav)

  useEffect(() => {
    setOpen(false)
  }, [location.pathname, setOpen])

  useEffect(() => {
    if (!isOpen) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, setOpen])

  return (
    <>
      <nav
        aria-label="Primary mobile"
        className="border-line bg-void/90 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        <ul className="mx-auto flex max-w-md items-stretch justify-between px-2">
          {primaryModules.map((module) => (
            <li key={module.id} className="flex-1">
              <NavLink
                to={module.route}
                end={module.id === 'dashboard'}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center gap-1 rounded-xl px-1 py-2.5 text-[10px] transition-colors',
                    isActive ? 'text-neon-cyan' : 'text-faint hover:text-muted',
                  )
                }
              >
                <module.icon className="h-5 w-5" aria-hidden="true" />
                <span className="truncate">{module.title.split(' ')[0]}</span>
              </NavLink>
            </li>
          ))}
          <li className="flex-1">
            <button
              type="button"
              onClick={toggle}
              aria-expanded={isOpen}
              aria-label="Open all modules"
              className={cn(
                'flex w-full flex-col items-center gap-1 rounded-xl px-1 py-2.5 text-[10px] transition-colors',
                isOpen ? 'text-neon-cyan' : 'text-faint hover:text-muted',
              )}
            >
              <LayoutGrid className="h-5 w-5" aria-hidden="true" />
              <span>More</span>
            </button>
          </li>
        </ul>
      </nav>

      <AnimatePresence>
        {isOpen ? (
          <m.div
            className="fixed inset-0 z-50 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button
              type="button"
              aria-label="Close navigation"
              className="bg-void/80 absolute inset-0 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />
            <m.div
              role="dialog"
              aria-modal="true"
              aria-label="All modules"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 320 }}
              className="border-line bg-abyss absolute inset-x-0 bottom-0 max-h-[82dvh] overflow-y-auto rounded-t-3xl border-t p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
            >
              <div className="mb-5 flex items-center justify-between">
                <Logo compact />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setOpen(false)}
                  aria-label="Close navigation"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </Button>
              </div>

              <div className="space-y-5">
                {moduleGroups.map((group) => (
                  <div key={group}>
                    <p className="text-faint px-1 text-[10px] tracking-[0.24em] uppercase">
                      {group}
                    </p>
                    <ul className="mt-2 grid grid-cols-2 gap-2">
                      {getModulesByGroup(group).map((module) => (
                        <li key={module.id}>
                          <NavLink
                            to={module.route}
                            className={({ isActive }) =>
                              cn(
                                'flex items-center gap-2 rounded-xl border px-3 py-3 text-sm',
                                isActive
                                  ? 'border-neon-purple/30 bg-neon-purple/10 text-ink'
                                  : 'border-line text-muted bg-white/5',
                              )
                            }
                          >
                            <module.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span className="truncate">{module.title}</span>
                          </NavLink>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <Button
                variant="ghost"
                className="text-danger hover:bg-danger/10 hover:text-danger mt-5 w-full justify-start"
                onClick={() => void signOut()}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </Button>
            </m.div>
          </m.div>
        ) : null}
      </AnimatePresence>
    </>
  )
}
