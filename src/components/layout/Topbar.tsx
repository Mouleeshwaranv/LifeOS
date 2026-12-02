import { Menu, Search, Sparkles } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'

import { getModuleByPath } from '@/app/module-registry'
import { Button } from '@/components/ui/Button'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils/cn'
import { useShellStore } from '@/stores/shell-store'

export function Topbar() {
  const location = useLocation()
  const currentModule = getModuleByPath(location.pathname)
  const toggleMobileNav = useShellStore((state) => state.toggleMobileNav)

  return (
    <header className="border-line bg-void/70 sticky top-0 z-30 border-b pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={toggleMobileNav}
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </Button>

        <div className="min-w-0 flex-1">
          <p className="text-faint text-[10px] tracking-[0.24em] uppercase">
            {currentModule.group}
          </p>
          <p className="font-display text-ink truncate text-sm font-medium">
            {currentModule.title}
          </p>
        </div>

        <button
          type="button"
          disabled
          title="Command palette arrives in Phase 1"
          className="border-line text-faint hidden h-9 items-center gap-2 rounded-xl border bg-white/5 px-3 text-xs sm:flex"
        >
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
          Search
          <kbd className="border-line bg-abyss rounded border px-1.5 py-0.5 text-[10px]">⌘K</kbd>
        </button>

        <Link
          to="/assistant"
          className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-2')}
        >
          <Sparkles className="text-neon-cyan h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">AI Assistant</span>
          <span className="sm:hidden">AI</span>
        </Link>
      </div>
    </header>
  )
}
