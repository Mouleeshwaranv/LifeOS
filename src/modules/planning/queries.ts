import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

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
  all: ['planning'] as const,
  plans: () => [...planningKeys.all, 'plans'] as const,
  overview: () => [...planningKeys.all, 'overview'] as const,
}

export function usePlans() {
  return useQuery({
    queryKey: planningKeys.plans(),
    queryFn: listPlans,
  })
}

export function usePlanningOverview() {
  return useQuery({
    queryKey: planningKeys.overview(),
    queryFn: getPlanningOverview,
  })
}

function useInvalidatePlanning() {
  const queryClient = useQueryClient()

  return async () => {
    await queryClient.invalidateQueries({ queryKey: planningKeys.all })
  }
}

export function useCreatePlan() {
  const invalidate = useInvalidatePlanning()

  return useMutation({
    mutationFn: (input: PlanInput) => createPlan(input),
    onSuccess: invalidate,
  })
}

export function useUpdatePlan() {
  const invalidate = useInvalidatePlanning()

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: PlanInput }) => updatePlan(id, input),
    onSuccess: invalidate,
  })
}

export function useDeletePlan() {
  const invalidate = useInvalidatePlanning()

  return useMutation({
    mutationFn: (id: string) => deletePlan(id),
    onSuccess: invalidate,
  })
}

export function useCreatePlanItem() {
  const invalidate = useInvalidatePlanning()

  return useMutation({
    mutationFn: ({ planId, input }: { planId: string; input: PlanItemInput }) =>
      createPlanItem(planId, input),
    onSuccess: invalidate,
  })
}

export function useUpdatePlanItem() {
  const invalidate = useInvalidatePlanning()

  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: PlanItemPatch }) => updatePlanItem(id, patch),
    onSuccess: invalidate,
  })
}

export function useDeletePlanItem() {
  const invalidate = useInvalidatePlanning()

  return useMutation({
    mutationFn: (id: string) => deletePlanItem(id),
    onSuccess: invalidate,
  })
}
