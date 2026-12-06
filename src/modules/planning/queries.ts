import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { useAuth } from '@/app/providers/AuthContext'
import type { OwnedMutationContext } from '@/lib/query/mutation-owner'
import { privateQueryRoots } from '@/lib/query/private-cache'

import {
  createPlan,
  createPlanItem,
  deletePlan,
  deletePlanItem,
  getPlanningOverview,
  listPlans,
  updatePlan,
  updatePlanItem,
} from './api'
import type { PlanInput, PlanItemInput, PlanItemPatch } from './schemas'

export const planningKeys = {
  all: (userId: string) => [privateQueryRoots.planning, userId] as const,
  plans: (userId: string) => [...planningKeys.all(userId), 'plans'] as const,
  overview: (userId: string) => [...planningKeys.all(userId), 'overview'] as const,
}

export function usePlans() {
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useQuery({
    queryKey: planningKeys.plans(userId ?? 'signed-out'),
    queryFn: ({ signal }) => {
      if (!userId) throw new Error('You need to be signed in to manage plans.')
      return listPlans({ signal, expectedUserId: userId })
    },
    enabled: Boolean(userId),
  })
}

export function usePlanningOverview() {
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useQuery({
    queryKey: planningKeys.overview(userId ?? 'signed-out'),
    queryFn: ({ signal }) => {
      if (!userId) throw new Error('You need to be signed in to manage plans.')
      return getPlanningOverview({ signal, expectedUserId: userId })
    },
    enabled: Boolean(userId),
  })
}

function useInvalidatePlanning() {
  const queryClient = useQueryClient()

  return useCallback(
    async (ownerUserId: string | null) => {
      if (!ownerUserId) return
      await queryClient.invalidateQueries({ queryKey: planningKeys.all(ownerUserId) })
    },
    [queryClient],
  )
}

export function useCreatePlan() {
  const { user } = useAuth()
  const ownerUserId = user?.id ?? null
  const invalidate = useInvalidatePlanning()

  return useMutation({
    mutationFn: (input: PlanInput) => createPlan(input),
    onMutate: (): OwnedMutationContext => ({ ownerUserId }),
    onSuccess: async (_data, _variables, context) => {
      await invalidate(context?.ownerUserId ?? null)
    },
  })
}

export function useUpdatePlan() {
  const { user } = useAuth()
  const ownerUserId = user?.id ?? null
  const invalidate = useInvalidatePlanning()

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: PlanInput }) => updatePlan(id, input),
    onMutate: (): OwnedMutationContext => ({ ownerUserId }),
    onSuccess: async (_data, _variables, context) => {
      await invalidate(context?.ownerUserId ?? null)
    },
  })
}

export function useDeletePlan() {
  const { user } = useAuth()
  const ownerUserId = user?.id ?? null
  const invalidate = useInvalidatePlanning()

  return useMutation({
    mutationFn: (id: string) => deletePlan(id),
    onMutate: (): OwnedMutationContext => ({ ownerUserId }),
    onSuccess: async (_data, _variables, context) => {
      await invalidate(context?.ownerUserId ?? null)
    },
  })
}

export function useCreatePlanItem() {
  const { user } = useAuth()
  const ownerUserId = user?.id ?? null
  const invalidate = useInvalidatePlanning()

  return useMutation({
    mutationFn: ({ planId, input }: { planId: string; input: PlanItemInput }) =>
      createPlanItem(planId, input),
    onMutate: (): OwnedMutationContext => ({ ownerUserId }),
    onSuccess: async (_data, _variables, context) => {
      await invalidate(context?.ownerUserId ?? null)
    },
  })
}

export function useUpdatePlanItem() {
  const { user } = useAuth()
  const ownerUserId = user?.id ?? null
  const invalidate = useInvalidatePlanning()

  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: PlanItemPatch }) => updatePlanItem(id, patch),
    onMutate: (): OwnedMutationContext => ({ ownerUserId }),
    onSuccess: async (_data, _variables, context) => {
      await invalidate(context?.ownerUserId ?? null)
    },
  })
}

export function useDeletePlanItem() {
  const { user } = useAuth()
  const ownerUserId = user?.id ?? null
  const invalidate = useInvalidatePlanning()

  return useMutation({
    mutationFn: (id: string) => deletePlanItem(id),
    onMutate: (): OwnedMutationContext => ({ ownerUserId }),
    onSuccess: async (_data, _variables, context) => {
      await invalidate(context?.ownerUserId ?? null)
    },
  })
}
