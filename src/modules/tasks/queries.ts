import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { useAuth } from '@/app/providers/AuthContext'
import { useInvalidateUserStats } from '@/modules/gamification/queries'
import type { OwnedMutationContext } from '@/lib/query/mutation-owner'
import { privateQueryRoots } from '@/lib/query/private-cache'

import {
  completeTask,
  createTask,
  deleteTask,
  getTaskById,
  getTasks,
  reopenTask,
  startTask,
  updateTask,
} from './api'
import type { CreateTaskInput, TaskFilters, UpdateTaskInput } from './types'

export const taskKeys = {
  all: (userId: string) => [privateQueryRoots.tasks, userId] as const,
  lists: (userId: string) => [...taskKeys.all(userId), 'list'] as const,
  list: (userId: string, filters: TaskFilters) => [...taskKeys.lists(userId), filters] as const,
  details: (userId: string) => [...taskKeys.all(userId), 'detail'] as const,
  detail: (userId: string, id: string) => [...taskKeys.details(userId), id] as const,
}

function useInvalidateTasks() {
  const queryClient = useQueryClient()

  return useCallback(
    async (ownerUserId: string | null) => {
      if (!ownerUserId) return
      await queryClient.invalidateQueries({ queryKey: taskKeys.all(ownerUserId) })
    },
    [queryClient],
  )
}

export function useTasks(filters: TaskFilters = {}) {
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useQuery({
    queryKey: taskKeys.list(userId ?? 'signed-out', filters),
    queryFn: ({ signal }) => {
      if (!userId) throw new Error('You need to be signed in to view tasks.')
      return getTasks(filters, { signal, expectedUserId: userId })
    },
    enabled: Boolean(userId),
  })
}

export function useTask(id?: string) {
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useQuery({
    queryKey: taskKeys.detail(userId ?? 'signed-out', id ?? ''),
    queryFn: ({ signal }) => {
      if (!userId) throw new Error('You need to be signed in to view tasks.')
      if (!id) throw new Error('A task id is required.')
      return getTaskById(id, { signal, expectedUserId: userId })
    },
    enabled: Boolean(userId && id),
  })
}

export function useCreateTask() {
  const { user } = useAuth()
  const ownerUserId = user?.id ?? null
  const invalidate = useInvalidateTasks()

  return useMutation({
    mutationFn: (input: CreateTaskInput) => createTask(input),
    onMutate: (): OwnedMutationContext => ({ ownerUserId }),
    onSuccess: async (_data, _variables, context) => {
      await invalidate(context?.ownerUserId ?? null)
    },
  })
}

export function useUpdateTask() {
  const { user } = useAuth()
  const ownerUserId = user?.id ?? null
  const invalidate = useInvalidateTasks()

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateTaskInput }) => updateTask(id, input),
    onMutate: (): OwnedMutationContext => ({ ownerUserId }),
    onSuccess: async (_data, _variables, context) => {
      await invalidate(context?.ownerUserId ?? null)
    },
  })
}

export function useDeleteTask() {
  const { user } = useAuth()
  const ownerUserId = user?.id ?? null
  const invalidate = useInvalidateTasks()

  return useMutation({
    mutationFn: (id: string) => deleteTask(id),
    onMutate: (): OwnedMutationContext => ({ ownerUserId }),
    // A zero-row delete throws "Task not found.", so reconcile the list on
    // settled as well. The rejection is preserved and still reported as a
    // failure by the page.
    onSettled: async (_data, _error, _variables, context) => {
      await invalidate(context?.ownerUserId ?? null)
    },
  })
}

export function useStartTask() {
  const { user } = useAuth()
  const ownerUserId = user?.id ?? null
  const invalidate = useInvalidateTasks()

  return useMutation({
    mutationFn: (id: string) => startTask(id),
    onMutate: (): OwnedMutationContext => ({ ownerUserId }),
    onSuccess: async (_data, _variables, context) => {
      await invalidate(context?.ownerUserId ?? null)
    },
  })
}

export function useCompleteTask() {
  const { user } = useAuth()
  const ownerUserId = user?.id ?? null
  const invalidateTasks = useInvalidateTasks()
  const invalidateUserStats = useInvalidateUserStats()

  return useMutation({
    mutationFn: (id: string) => completeTask(id),
    onMutate: (): OwnedMutationContext => ({ ownerUserId }),
    onSuccess: async (_data, _variables, context) => {
      const owner = context?.ownerUserId ?? null
      await Promise.all([invalidateTasks(owner), invalidateUserStats(owner)])
    },
  })
}

export function useReopenTask() {
  const { user } = useAuth()
  const ownerUserId = user?.id ?? null
  const invalidate = useInvalidateTasks()

  return useMutation({
    mutationFn: (id: string) => reopenTask(id),
    onMutate: (): OwnedMutationContext => ({ ownerUserId }),
    onSuccess: async (_data, _variables, context) => {
      await invalidate(context?.ownerUserId ?? null)
    },
  })
}
