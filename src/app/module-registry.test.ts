import { describe, expect, it } from 'vitest'

import {
  getModuleById,
  getModuleByPath,
  getModulesByGroup,
  moduleGroups,
  modules,
  primaryModules,
} from './module-registry'

describe('module registry', () => {
  it('registers all twelve modules', () => {
    expect(modules).toHaveLength(12)
  })

  it('uses unique ids and routes', () => {
    expect(new Set(modules.map((module) => module.id)).size).toBe(modules.length)
    expect(new Set(modules.map((module) => module.route)).size).toBe(modules.length)
  })

  it('places every module in a known group', () => {
    for (const module of modules) {
      expect(moduleGroups).toContain(module.group)
      expect(getModulesByGroup(module.group)).toContain(module)
    }
  })

  it('exposes primary modules for mobile navigation', () => {
    expect(primaryModules.length).toBeGreaterThanOrEqual(4)
    expect(primaryModules.every((module) => module.primary)).toBe(true)
  })

  it('looks up a module by id', () => {
    expect(getModuleById('tasks').route).toBe('/tasks')
  })

  it('throws for an unknown id', () => {
    // @ts-expect-error deliberately invalid id
    expect(() => getModuleById('unknown')).toThrow()
  })

  it('matches module routes and nested paths', () => {
    expect(getModuleByPath('/tasks').id).toBe('tasks')
    expect(getModuleByPath('/tasks/123').id).toBe('tasks')
  })

  it('falls back to the dashboard for unknown paths', () => {
    expect(getModuleByPath('/not-a-module').id).toBe('dashboard')
  })
})
