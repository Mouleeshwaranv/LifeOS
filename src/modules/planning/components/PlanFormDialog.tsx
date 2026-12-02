import { useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'

import { defaultRange, todayIso } from '../date-ranges'
import { getErrorMessage, getFieldErrors, planInputSchema, type PlanInput } from '../schemas'
import {
  cadenceLabels,
  planCadences,
  planPriorities,
  planStatuses,
  priorityLabels,
  statusLabels,
  type PlanCadence,
  type PlanPriority,
  type PlanStatus,
  type PlanWithItems,
} from '../types'

export interface PlanFormDialogProps {
  plan?: PlanWithItems | null
  defaultDate?: string
  onClose: () => void
  onSubmit: (input: PlanInput) => Promise<void>
}

export function PlanFormDialog({
  plan = null,
  defaultDate,
  onClose,
  onSubmit,
}: PlanFormDialogProps) {
  const isEditing = plan !== null
  const initialStart = plan?.starts_on ?? defaultDate ?? todayIso()
  const initialRange = defaultRange('weekly', initialStart)

  const [values, setValues] = useState<PlanInput>(() =>
    plan
      ? {
          title: plan.title,
          description: plan.description,
          cadence: plan.cadence,
          status: plan.status,
          priority: plan.priority,
          starts_on: plan.starts_on,
          due_on: plan.due_on,
        }
      : {
          title: '',
          description: '',
          cadence: 'weekly',
          status: 'planned',
          priority: 'medium',
          starts_on: initialRange.starts_on,
          due_on: initialRange.due_on,
        },
  )
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  function update<K extends keyof PlanInput>(key: K, value: PlanInput[K]) {
    setValues((previous) => ({ ...previous, [key]: value }))
  }

  function handleCadence(cadence: PlanCadence) {
    setValues((previous) => {
      if (isEditing) return { ...previous, cadence }

      const range = defaultRange(cadence, previous.starts_on)
      return { ...previous, cadence, starts_on: range.starts_on, due_on: range.due_on }
    })
  }

  function handleStartDate(startsOn: string) {
    setValues((previous) => {
      if (isEditing || !startsOn) return { ...previous, starts_on: startsOn }

      const range = defaultRange(previous.cadence, startsOn)
      return { ...previous, starts_on: range.starts_on, due_on: range.due_on }
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    const parsed = planInputSchema.safeParse(values)
    if (!parsed.success) {
      setFieldErrors(getFieldErrors(parsed.error))
      return
    }

    setFieldErrors({})
    setIsSubmitting(true)

    try {
      await onSubmit(parsed.data)
    } catch (error) {
      setFormError(getErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal
      open
      title={isEditing ? 'Edit plan' : 'New plan'}
      description={
        isEditing
          ? 'Update the scope, dates or status of this plan.'
          : 'Choose a cadence and LifeOS suggests a matching date range.'
      }
      onClose={onClose}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="plan-form" isLoading={isSubmitting}>
            {isEditing ? 'Save changes' : 'Create plan'}
          </Button>
        </>
      }
    >
      <form
        id="plan-form"
        className="space-y-4"
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
      >
        <Input
          label="Title"
          name="title"
          placeholder="Deep work week"
          value={values.title}
          onChange={(event) => update('title', event.target.value)}
          error={fieldErrors.title}
          maxLength={120}
          autoFocus
          required
        />

        <Textarea
          label="Description"
          name="description"
          placeholder="What does success look like?"
          value={values.description}
          onChange={(event) => update('description', event.target.value)}
          error={fieldErrors.description}
          maxLength={2000}
        />

        <div className="grid gap-3 sm:grid-cols-3">
          <Select
            label="Cadence"
            value={values.cadence}
            onChange={(event) => handleCadence(event.target.value as PlanCadence)}
          >
            {planCadences.map((cadence) => (
              <option key={cadence} value={cadence}>
                {cadenceLabels[cadence]}
              </option>
            ))}
          </Select>

          <Select
            label="Status"
            value={values.status}
            onChange={(event) => update('status', event.target.value as PlanStatus)}
          >
            {planStatuses.map((status) => (
              <option key={status} value={status}>
                {statusLabels[status]}
              </option>
            ))}
          </Select>

          <Select
            label="Priority"
            value={values.priority}
            onChange={(event) => update('priority', event.target.value as PlanPriority)}
          >
            {planPriorities.map((priority) => (
              <option key={priority} value={priority}>
                {priorityLabels[priority]}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Start date"
            type="date"
            name="starts_on"
            value={values.starts_on}
            max={values.due_on}
            onChange={(event) => handleStartDate(event.target.value)}
            error={fieldErrors.starts_on}
            required
          />
          <Input
            label="Deadline"
            type="date"
            name="due_on"
            value={values.due_on}
            min={values.starts_on}
            onChange={(event) => update('due_on', event.target.value)}
            error={fieldErrors.due_on}
            required
          />
        </div>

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
  )
}
