import { m } from 'framer-motion'
import { Bell, CalendarClock, LockKeyhole, Trophy, Zap } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { cn } from '@/lib/utils/cn'

import { joinLocalDateTime, toLocalDate, toLocalTime } from '../presentation'
import { createTaskSchema, getErrorMessage, getFieldErrors } from '../schemas'
import {
  taskDifficulties,
  taskDifficultyLabels,
  taskPriorities,
  taskPriorityLabels,
  type CreateTaskInput,
  type Task,
  type TaskDifficulty,
  type TaskPriority,
} from '../types'
import { TASK_XP_REWARDS, xpRewardFor } from '../xp'

export interface TaskFormDialogProps {
  task?: Task | null
  onClose: () => void
  onSubmit: (input: CreateTaskInput) => Promise<void>
}

interface TaskFormValues {
  title: string
  description: string
  priority: TaskPriority
  difficulty: TaskDifficulty
  due_date: string
  due_time: string
  reminder_date: string
  reminder_time: string
}

const DEFAULT_DUE_TIME = '17:00'
const DEFAULT_REMINDER_TIME = '09:00'

function initialValues(task?: Task | null): TaskFormValues {
  return {
    title: task?.title ?? '',
    description: task?.description ?? '',
    priority: task?.priority ?? 'medium',
    difficulty: task?.difficulty ?? 'medium',
    due_date: toLocalDate(task?.due_at ?? null),
    due_time: toLocalTime(task?.due_at ?? null),
    reminder_date: toLocalDate(task?.remind_at ?? null),
    reminder_time: toLocalTime(task?.remind_at ?? null),
  }
}

export function TaskFormDialog({ task = null, onClose, onSubmit }: TaskFormDialogProps) {
  const isEditing = task !== null
  const [initial] = useState(() => initialValues(task))
  const [values, setValues] = useState<TaskFormValues>(initial)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false)
  const submittingRef = useRef(false)

  const estimatedXp = xpRewardFor(values.difficulty)
  const earnedXp = task?.xp_awarded ?? 0
  const alreadyEarned = earnedXp > 0
  const isDirty = JSON.stringify(values) !== JSON.stringify(initial)

  function update<K extends keyof TaskFormValues>(key: K, value: TaskFormValues[K]) {
    setValues((previous) => ({ ...previous, [key]: value }))
  }

  function updateDueDate(value: string) {
    setValues((previous) => ({
      ...previous,
      due_date: value,
      due_time: value ? previous.due_time || DEFAULT_DUE_TIME : '',
    }))
  }

  function updateReminderDate(value: string) {
    setValues((previous) => ({
      ...previous,
      reminder_date: value,
      reminder_time: value ? previous.reminder_time || DEFAULT_REMINDER_TIME : '',
    }))
  }

  function requestClose() {
    if (submittingRef.current) return

    if (isDirty) {
      setShowDiscardConfirm(true)
      return
    }

    onClose()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (submittingRef.current) return

    setFormError(null)

    const customErrors: Record<string, string> = {}
    if (values.due_date && !values.due_time) {
      customErrors.due_time = 'Choose a time for the due date.'
    }
    if (values.reminder_date && !values.reminder_time) {
      customErrors.reminder_time = 'Choose a time for the reminder.'
    }

    if (Object.keys(customErrors).length > 0) {
      setFieldErrors(customErrors)
      return
    }

    const parsed = createTaskSchema.safeParse({
      ...values,
      due_at: joinLocalDateTime(values.due_date, values.due_time),
      remind_at: joinLocalDateTime(values.reminder_date, values.reminder_time),
    })

    if (!parsed.success) {
      const errors = getFieldErrors(parsed.error)

      if (errors.due_at) {
        errors.due_time = errors.due_at
        delete errors.due_at
      }
      if (errors.remind_at) {
        errors.reminder_time = errors.remind_at
        delete errors.remind_at
      }

      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    submittingRef.current = true
    setIsSubmitting(true)

    try {
      await onSubmit(parsed.data)
    } catch (error) {
      setFormError(getErrorMessage(error))
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <Modal
        open
        title={isEditing ? 'Edit task' : 'New task'}
        description={
          isEditing
            ? 'Update the task details. Status and earned XP stay under database control.'
            : 'Capture one clear next action. You can refine the details any time.'
        }
        onClose={requestClose}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={requestClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" form="task-form" isLoading={isSubmitting}>
              {isEditing ? 'Save changes' : 'Create task'}
            </Button>
          </>
        }
      >
        <form
          id="task-form"
          className="space-y-5"
          onSubmit={(event) => void handleSubmit(event)}
          noValidate
        >
          <fieldset disabled={isSubmitting} className="min-w-0 space-y-5">
            <Input
              label="Task title"
              name="title"
              placeholder="Ship the Tasks dashboard"
              value={values.title}
              onChange={(event) => update('title', event.target.value)}
              error={fieldErrors.title}
              maxLength={160}
              autoFocus
              required
            />

            <Textarea
              label="Description"
              name="description"
              placeholder="What does done look like?"
              value={values.description}
              onChange={(event) => update('description', event.target.value)}
              error={fieldErrors.description}
              maxLength={2000}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                label="Priority"
                value={values.priority}
                onChange={(event) => update('priority', event.target.value as TaskPriority)}
              >
                {taskPriorities.map((priority) => (
                  <option key={priority} value={priority}>
                    {taskPriorityLabels[priority]}
                  </option>
                ))}
              </Select>

              <Select
                label="Difficulty"
                value={values.difficulty}
                onChange={(event) => update('difficulty', event.target.value as TaskDifficulty)}
              >
                {taskDifficulties.map((difficulty) => (
                  <option key={difficulty} value={difficulty}>
                    {taskDifficultyLabels[difficulty]} · {TASK_XP_REWARDS[difficulty]} XP
                  </option>
                ))}
              </Select>
            </div>

            <div className="border-line bg-void/30 space-y-3 rounded-xl border p-3.5">
              <div className="flex items-center gap-2">
                <CalendarClock className="text-neon-cyan h-4 w-4" aria-hidden="true" />
                <h3 className="text-ink text-sm font-medium">Due date and time</h3>
                <span className="text-faint text-xs">Optional</span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Due date"
                  type="date"
                  name="due_date"
                  value={values.due_date}
                  onChange={(event) => updateDueDate(event.target.value)}
                  error={fieldErrors.due_date}
                />
                <Input
                  label="Due time"
                  type="time"
                  name="due_time"
                  value={values.due_time}
                  onChange={(event) => update('due_time', event.target.value)}
                  error={fieldErrors.due_time}
                  hint={
                    values.due_date
                      ? 'Local time. Defaults to 5:00 PM.'
                      : 'Choose a due date first.'
                  }
                  disabled={!values.due_date}
                />
              </div>
            </div>

            <div className="border-line bg-void/30 space-y-3 rounded-xl border p-3.5">
              <div className="flex items-center gap-2">
                <Bell className="text-neon-purple h-4 w-4" aria-hidden="true" />
                <h3 className="text-ink text-sm font-medium">Reminder</h3>
                <span className="text-faint text-xs">Optional</span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Reminder date"
                  type="date"
                  name="reminder_date"
                  value={values.reminder_date}
                  onChange={(event) => updateReminderDate(event.target.value)}
                  error={fieldErrors.reminder_date}
                />
                <Input
                  label="Reminder time"
                  type="time"
                  name="reminder_time"
                  value={values.reminder_time}
                  onChange={(event) => update('reminder_time', event.target.value)}
                  error={fieldErrors.reminder_time}
                  hint={
                    values.reminder_date
                      ? 'Local time. Must be at or before the due date.'
                      : 'Choose a reminder date first.'
                  }
                  disabled={!values.reminder_date}
                />
              </div>
            </div>
          </fieldset>

          <div
            className={cn(
              'grid gap-3',
              alreadyEarned ? 'sm:grid-cols-2' : 'sm:grid-cols-1',
            )}
          >
            {alreadyEarned ? (
              <div className="border-success/25 bg-success/5 flex flex-col justify-between gap-3 rounded-xl border px-4 py-3.5">
                <div className="flex items-start gap-2.5">
                  <span className="border-success/30 bg-success/10 text-success flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border">
                    <Trophy className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-ink text-sm font-medium">Original XP earned</p>
                    <p className="text-faint mt-0.5 text-xs">
                      This snapshot is permanent. Changing difficulty will not change it, and
                      editing never awards XP again.
                    </p>
                  </div>
                </div>
                <p className="text-success font-display text-xl font-semibold">{earnedXp} XP</p>
              </div>
            ) : null}

            <div className="border-neon-cyan/20 bg-neon-cyan/5 flex flex-col justify-between gap-3 rounded-xl border px-4 py-3.5">
              <div className="flex items-start gap-2.5">
                <span className="border-neon-cyan/30 bg-neon-cyan/10 text-neon-cyan flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border">
                  <Zap className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-ink text-sm font-medium">Estimated reward</p>
                  <p className="text-faint mt-0.5 text-xs">
                    {alreadyEarned
                      ? 'Preview for the selected difficulty. The database will not award this again.'
                      : 'Final XP is calculated by the database when you complete the task.'}
                  </p>
                </div>
              </div>
              <m.p
                key={estimatedXp}
                initial={{ opacity: 0.35, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                className="text-neon-cyan font-display text-xl font-semibold"
              >
                {estimatedXp} XP
              </m.p>
            </div>
          </div>

          {isEditing ? (
            <p className="text-faint flex items-start gap-2 text-xs">
              <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Status, completion time and XP are managed by secure database functions. Editing
              this task cannot change them.
            </p>
          ) : null}

          {formError ? (
            <p
              role="alert"
              className="border-danger/30 bg-danger/10 text-danger rounded-xl border px-3 py-2 text-sm"
            >
              {formError}
            </p>
          ) : null}
        </form>
      </Modal>

      <Modal
        open={showDiscardConfirm}
        title="Discard unsaved changes?"
        description="Your edits have not been saved yet."
        onClose={() => setShowDiscardConfirm(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowDiscardConfirm(false)}>
              Keep editing
            </Button>
            <Button variant="danger" onClick={onClose}>
              Discard changes
            </Button>
          </>
        }
      >
        <p className="text-muted text-sm">
          Close the task editor and lose the changes you made in this dialog.
        </p>
      </Modal>
    </>
  )
}
