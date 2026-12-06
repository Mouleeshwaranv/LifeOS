import {
  BarChart3,
  CalendarDays,
  CalendarRange,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  NotebookPen,
  Repeat2,
  Sparkles,
  Target,
  Timer,
  Trophy,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

export type ModuleId =
  | 'dashboard'
  | 'tasks'
  | 'planning'
  | 'habits'
  | 'goals'
  | 'calendar'
  | 'study'
  | 'finance'
  | 'focus'
  | 'journal'
  | 'analytics'
  | 'gamification'
  | 'assistant'

export type ModuleGroup = 'Overview' | 'Plan' | 'Rituals' | 'Growth' | 'Intelligence'

export type ModuleStatus = 'foundation' | 'planned' | 'in-progress' | 'live'

export interface ModuleDefinition {
  id: ModuleId
  title: string
  description: string
  route: string
  icon: LucideIcon
  group: ModuleGroup
  phase: number
  status: ModuleStatus
  primary?: boolean
  highlights: string[]
}

export const moduleGroups: ModuleGroup[] = ['Overview', 'Plan', 'Rituals', 'Growth', 'Intelligence']

export const modules: ModuleDefinition[] = [
  {
    id: 'dashboard',
    title: 'Dashboard',
    description: 'A single command center for today: tasks, habits, goals, focus and momentum.',
    route: '/dashboard',
    icon: LayoutDashboard,
    group: 'Overview',
    phase: 2,
    status: 'foundation',
    primary: true,
    highlights: ['Today view', 'Momentum widgets', 'Quick capture', 'Daily brief'],
  },
  {
    id: 'tasks',
    title: 'Task Manager',
    description: 'Projects, priorities, recurrence and checklists that connect to goals.',
    route: '/tasks',
    icon: ListChecks,
    group: 'Plan',
    phase: 2,
    status: 'live',
    primary: true,
    highlights: [
      'Search, filters and sorting',
      'Create and edit tasks',
      'Secure status transitions',
      'XP rewards and levels',
    ],
  },
  {
    id: 'planning',
    title: 'Planning',
    description: 'Daily, weekly and monthly plans with the activities that move them forward.',
    route: '/planning',
    icon: CalendarRange,
    group: 'Plan',
    phase: 2,
    status: 'live',
    highlights: [
      'Daily, weekly and monthly cadence',
      'Task and activity checklists',
      'List and calendar views',
      'Progress tracking',
    ],
  },
  {
    id: 'habits',
    title: 'Habit Tracker',
    description: 'Build consistency with daily grids, streaks and gentle recovery.',
    route: '/habits',
    icon: Repeat2,
    group: 'Rituals',
    phase: 2,
    status: 'planned',
    primary: true,
    highlights: ['Daily grid', 'Streaks', 'Flexible schedules', 'Habit insights'],
  },
  {
    id: 'goals',
    title: 'Goal Management',
    description: 'Turn ambitions into measurable outcomes, key results and milestones.',
    route: '/goals',
    icon: Target,
    group: 'Plan',
    phase: 3,
    status: 'planned',
    highlights: ['OKRs', 'Milestones', 'Progress tracking', 'Cross-module links'],
  },
  {
    id: 'calendar',
    title: 'Calendar',
    description: 'A unified time map for tasks, study blocks, focus sessions and events.',
    route: '/calendar',
    icon: CalendarDays,
    group: 'Plan',
    phase: 3,
    status: 'planned',
    primary: true,
    highlights: ['Month, week and agenda', 'Reminders', 'Recurring events', 'Time blocking'],
  },
  {
    id: 'study',
    title: 'Study Center',
    description: 'Courses, topics, spaced repetition and study sessions in one place.',
    route: '/study',
    icon: GraduationCap,
    group: 'Growth',
    phase: 5,
    status: 'planned',
    highlights: ['Courses and topics', 'Flashcards', 'Study sessions', 'Mastery tracking'],
  },
  {
    id: 'finance',
    title: 'Finance Manager',
    description: 'Accounts, transactions, budgets and trends without spreadsheet friction.',
    route: '/finance',
    icon: Wallet,
    group: 'Growth',
    phase: 6,
    status: 'planned',
    highlights: ['Accounts', 'Budgets', 'Recurring transactions', 'Monthly reports'],
  },
  {
    id: 'focus',
    title: 'Focus Mode',
    description: 'Deep-work timer, ambient scene and session history linked to real work.',
    route: '/focus',
    icon: Timer,
    group: 'Rituals',
    phase: 5,
    status: 'planned',
    highlights: ['Pomodoro timer', 'Ambient scene', 'Session history', 'Task linking'],
  },
  {
    id: 'journal',
    title: 'Digital Journal',
    description: 'A private space for reflection, mood, energy and AI-assisted summaries.',
    route: '/journal',
    icon: NotebookPen,
    group: 'Rituals',
    phase: 3,
    status: 'planned',
    highlights: ['Rich editor', 'Mood and energy', 'Tags', 'AI summaries'],
  },
  {
    id: 'analytics',
    title: 'Analytics',
    description: 'See the patterns behind your effort: trends, consistency and balance.',
    route: '/analytics',
    icon: BarChart3,
    group: 'Intelligence',
    phase: 4,
    status: 'planned',
    highlights: ['Daily rollups', 'Trend charts', 'Weekly review', 'Custom ranges'],
  },
  {
    id: 'gamification',
    title: 'Gamification',
    description: 'XP, levels, streaks, achievements and quests that reward real progress.',
    route: '/achievements',
    icon: Trophy,
    group: 'Intelligence',
    phase: 4,
    status: 'planned',
    highlights: ['XP and levels', 'Achievements', 'Daily quests', 'Streak protection'],
  },
  {
    id: 'assistant',
    title: 'AI Assistant',
    description: 'A context-aware copilot that can read, plan and act across your LifeOS.',
    route: '/assistant',
    icon: Sparkles,
    group: 'Intelligence',
    phase: 4,
    status: 'planned',
    primary: true,
    highlights: ['Streaming chat', 'Tool calling', 'Weekly insights', 'Semantic search'],
  },
]

export const primaryModules = modules.filter((module) => module.primary)

export function getModulesByGroup(group: ModuleGroup): ModuleDefinition[] {
  return modules.filter((module) => module.group === group)
}

export function getModuleById(id: ModuleId): ModuleDefinition {
  const module = modules.find((candidate) => candidate.id === id)
  if (!module) {
    throw new Error(`Unknown module: ${id}`)
  }
  return module
}

export function getModuleByPath(pathname: string): ModuleDefinition {
  const match = modules.find(
    (module) => pathname === module.route || pathname.startsWith(`${module.route}/`),
  )
  return match ?? getModuleById('dashboard')
}
