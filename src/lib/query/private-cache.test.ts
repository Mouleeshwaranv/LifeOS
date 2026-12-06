import { QueryClient } from '@tanstack/react-query'
import { waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { clearPrivateQueryCache, privateQueryRoots } from './private-cache'

function createClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
}

describe('clearPrivateQueryCache', () => {
  it('removes every private query root', () => {
    const queryClient = createClient()
    const privateKeys = [
      ['tasks', 'user-a', 'list', {}],
      ['tasks', 'user-a', 'detail', 'task-1'],
      ['planning', 'user-a', 'plans'],
      ['planning', 'user-a', 'overview'],
      ['user-stats', 'user-a', 'current'],
    ] as const

    for (const key of privateKeys) {
      queryClient.setQueryData(key, [{ id: 'cached' }])
    }

    clearPrivateQueryCache(queryClient)

    for (const key of privateKeys) {
      expect(queryClient.getQueryData(key)).toBeUndefined()
    }
  })

  it('preserves public query entries', () => {
    const queryClient = createClient()
    queryClient.setQueryData(['public-config'], { theme: 'dark' })
    queryClient.setQueryData(['tasks', 'user-a', 'list', {}], [{ id: 'task-a' }])

    clearPrivateQueryCache(queryClient)

    expect(queryClient.getQueryData(['public-config'])).toEqual({ theme: 'dark' })
    expect(queryClient.getQueryData(['tasks', 'user-a', 'list', {}])).toBeUndefined()
  })

  it('cancels an in-flight private query through its abort signal', async () => {
    const queryClient = createClient()
    let capturedSignal: AbortSignal | undefined

    const pending = queryClient
      .fetchQuery({
        queryKey: ['tasks', 'user-a', 'list', {}],
        queryFn: ({ signal }) => {
          capturedSignal = signal
          return new Promise(() => {})
        },
      })
      .catch(() => undefined)

    await waitFor(() => expect(capturedSignal).toBeDefined())
    expect(capturedSignal?.aborted).toBe(false)

    clearPrivateQueryCache(queryClient)

    await waitFor(() => expect(capturedSignal?.aborted).toBe(true))
    await pending
  })

  it('does not cancel an in-flight query for a public root', async () => {
    const queryClient = createClient()
    let capturedSignal: AbortSignal | undefined

    const pending = queryClient
      .fetchQuery({
        queryKey: ['public-config'],
        queryFn: ({ signal }) => {
          capturedSignal = signal
          return new Promise(() => {})
        },
      })
      .catch(() => undefined)

    await waitFor(() => expect(capturedSignal).toBeDefined())

    clearPrivateQueryCache(queryClient)

    expect(capturedSignal?.aborted).toBe(false)
    await queryClient.cancelQueries({ queryKey: ['public-config'] })
    await pending
  })

  it('clears cached mutation entries', () => {
    const queryClient = createClient()
    queryClient.getMutationCache().build(queryClient, {
      mutationFn: async () => 'ok',
    })
    expect(queryClient.getMutationCache().getAll()).toHaveLength(1)

    clearPrivateQueryCache(queryClient)

    expect(queryClient.getMutationCache().getAll()).toHaveLength(0)
  })

  it('is safe on an empty cache', () => {
    const queryClient = createClient()

    expect(() => clearPrivateQueryCache(queryClient)).not.toThrow()
  })

  it('exposes the private roots used by the modules', () => {
    expect(Object.values(privateQueryRoots)).toEqual(['tasks', 'planning', 'user-stats'])
  })
})
