import { Outlet } from 'react-router-dom'

import { MobileNav } from '@/components/layout/MobileNav'
import { Sidebar } from '@/components/layout/Sidebar'
import { Topbar } from '@/components/layout/Topbar'

export function AppShell() {
  return (
    <div className="relative min-h-dvh">
      <a
        href="#main"
        className="focus:bg-ink focus:text-void sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-xl focus:px-4 focus:py-2 focus:text-sm"
      >
        Skip to content
      </a>

      <div aria-hidden="true" className="aurora pointer-events-none fixed inset-0 -z-10" />
      <div
        aria-hidden="true"
        className="grid-overlay pointer-events-none fixed inset-0 -z-10 opacity-50"
      />

      <div className="mx-auto flex w-full max-w-[1600px]">
        <Sidebar className="hidden lg:flex" />

        <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
          <Topbar />
          <main id="main" className="flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pb-10">
            <Outlet />
          </main>
        </div>
      </div>

      <MobileNav />
    </div>
  )
}
