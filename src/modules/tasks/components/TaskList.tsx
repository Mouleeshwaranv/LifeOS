import { m } from 'framer-motion'

import type { Task } from '../types'
import { TaskCard } from './TaskCard'

export interface TaskListProps {
  tasks: Task[]
  busyTaskIds: ReadonlySet<string>
  onEdit: (task: Task) => void
  onStart: (task: Task) => void
  onComplete: (task: Task) => void
  onReopen: (task: Task) => void
  onDelete: (task: Task) => void
}

export function TaskList({
  tasks,
  busyTaskIds,
  onEdit,
  onStart,
  onComplete,
  onReopen,
  onDelete,
}: TaskListProps) {
  return (
    <ul className="grid gap-3 xl:grid-cols-2" aria-label="Tasks">
      {tasks.map((task, index) => (
        <m.li
          key={task.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.18) }}
        >
          <TaskCard
            task={task}
            isBusy={busyTaskIds.has(task.id)}
            onEdit={onEdit}
            onStart={onStart}
            onComplete={onComplete}
            onReopen={onReopen}
            onDelete={onDelete}
          />
        </m.li>
      ))}
    </ul>
  )
}
