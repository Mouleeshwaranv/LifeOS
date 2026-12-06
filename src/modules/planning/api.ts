import type { UserReadOptions } from '@/lib/query/read-options'
import { supabase } from '@/lib/supabase/client'

import { endOfWeek, todayIso } from './date-ranges'
import type { PlanInput, PlanItemInput, PlanItemPatch } from './schemas'
import { computePlanningSummary, pickUpcomingPlans, type PlanningSummary } from './stats'
import {
  asCadence,
  asItemKind,
  asPriority,
  asStatus,
  type Plan,
  type PlanCadence,
  type PlanItem,
  type PlanItemRow,
  type PlanPriority,
  type PlanRow,
  type PlanWithItems,
} from './types'

async function requireUserId(expectedUserId?: string): Promise<string> {
  const { data, error } = await supabase.auth.getUser()

  if (error) throw new Error(error.message)
  if (!data.user) throw new Error('You need to be signed in to manage plans.')
  if (expectedUserId && data.user.id !== expectedUserId) {
    throw new Error('Your session changed while data was loading. Please try again.')
  }

  return data.user.id
}

function mapPlan(row: PlanRow): Plan {
  return {
    id: row.id,
    user_id: row.user_id,
    title: row.title,
    description: row.description,
    cadence: asCadence(row.cadence),
    status: asStatus(row.status),
    priority: asPriority(row.priority),
    starts_on: row.starts_on,
    due_on: row.due_on,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

function mapItem(row: PlanItemRow): PlanItem {
  return {
    id: row.id,
    plan_id: row.plan_id,
    user_id: row.user_id,
    title: row.title,
    description: row.description,
    kind: asItemKind(row.kind),
    status: asStatus(row.status),
    priority: asPriority(row.priority),
    due_on: row.due_on,
    position: row.position,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

export async function listPlans(options: UserReadOptions = {}): Promise<PlanWithItems[]> {
  const userId = await requireUserId(options.expectedUserId)

  let planRequest = supabase
    .from('plans')
    .select('*')
    .eq('user_id', userId)
    .order('starts_on', { ascending: true })
    .order('created_at', { ascending: true })

  if (options.signal) {
    planRequest = planRequest.abortSignal(options.signal)
  }

  const { data: planRows, error } = await planRequest

  if (error) throw new Error(error.message)
  if (!planRows || planRows.length === 0) return []

  let itemRequest = supabase
    .from('plan_items')
    .select('*')
    .in(
      'plan_id',
      planRows.map((plan) => plan.id),
    )
    .eq('user_id', userId)
    .order('position', { ascending: true })
    .order('created_at', { ascending: true })

  if (options.signal) {
    itemRequest = itemRequest.abortSignal(options.signal)
  }

  const { data: itemRows, error: itemError } = await itemRequest

  if (itemError) throw new Error(itemError.message)

  const items = (itemRows ?? []).map(mapItem)

  return planRows.map((row) => ({
    ...mapPlan(row),
    items: items.filter((item) => item.plan_id === row.id),
  }))
}

export interface UpcomingPlan {
  id: string
  title: string
  cadence: PlanCadence
  priority: PlanPriority
  due_on: string
}

export interface PlanningOverview {
  summary: PlanningSummary
  upcoming: UpcomingPlan[]
}

export async function getPlanningOverview(
  options: UserReadOptions = {},
): Promise<PlanningOverview> {
  const userId = await requireUserId(options.expectedUserId)

  let planRequest = supabase
    .from('plans')
    .select('id,title,cadence,status,priority,starts_on,due_on')
    .eq('user_id', userId)

  if (options.signal) {
    planRequest = planRequest.abortSignal(options.signal)
  }

  const { data: planRows, error } = await planRequest

  if (error) throw new Error(error.message)

  const rows = planRows ?? []
  let itemRows: Pick<PlanItemRow, 'plan_id' | 'status' | 'due_on'>[] = []

  if (rows.length > 0) {
    let itemRequest = supabase
      .from('plan_items')
      .select('plan_id,status,due_on')
      .in(
        'plan_id',
        rows.map((plan) => plan.id),
      )
      .eq('user_id', userId)

    if (options.signal) {
      itemRequest = itemRequest.abortSignal(options.signal)
    }

    const { data, error: itemError } = await itemRequest

    if (itemError) throw new Error(itemError.message)
    itemRows = data ?? []
  }

  const today = todayIso()
  const summary = computePlanningSummary(
    rows.map((plan) => ({
      status: plan.status,
      starts_on: plan.starts_on,
      due_on: plan.due_on,
      items: itemRows.filter((item) => item.plan_id === plan.id),
    })),
    today,
    endOfWeek(today),
  )

  return {
    summary,
    upcoming: pickUpcomingPlans(rows, today).map((plan) => ({
      id: plan.id,
      title: plan.title,
      cadence: asCadence(plan.cadence),
      priority: asPriority(plan.priority),
      due_on: plan.due_on,
    })),
  }
}

export async function createPlan(input: PlanInput): Promise<Plan> {
  const userId = await requireUserId()

  const { data, error } = await supabase
    .from('plans')
    .insert({ ...input, user_id: userId })
    .select('*')
    .single()

  if (error) throw new Error(error.message)
  return mapPlan(data)
}

export async function updatePlan(id: string, input: PlanInput): Promise<Plan> {
  const userId = await requireUserId()

  const { data, error } = await supabase
    .from('plans')
    .update(input)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single()

  if (error) throw new Error(error.message)
  return mapPlan(data)
}

export async function deletePlan(id: string): Promise<void> {
  const userId = await requireUserId()

  const { error } = await supabase.from('plans').delete().eq('id', id).eq('user_id', userId)
  if (error) throw new Error(error.message)
}

export async function createPlanItem(planId: string, input: PlanItemInput): Promise<PlanItem> {
  const userId = await requireUserId()

  const { data, error } = await supabase
    .from('plan_items')
    .insert({ ...input, plan_id: planId, user_id: userId })
    .select('*')
    .single()

  if (error) throw new Error(error.message)
  return mapItem(data)
}

export async function updatePlanItem(id: string, patch: PlanItemPatch): Promise<PlanItem> {
  const userId = await requireUserId()

  const { data, error } = await supabase
    .from('plan_items')
    .update(patch)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single()

  if (error) throw new Error(error.message)
  return mapItem(data)
}

export async function deletePlanItem(id: string): Promise<void> {
  const userId = await requireUserId()

  const { error } = await supabase.from('plan_items').delete().eq('id', id).eq('user_id', userId)
  if (error) throw new Error(error.message)
}
