import { randomBytes } from 'node:crypto'

/**
 * Generated credentials for a disposable local Supabase user.
 *
 * These values are created in memory for one worker or one test attempt. They
 * are never written to a committed file or logged.
 */
export interface AuthUser {
  email: string
  username: string
  password: string
  displayName: string
}

export type AuthUserRole =
  'worker' | 'fresh' | 'signup' | 'roundtrip' | 'tasks' | 'planning' | 'isolation'

const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,32}$/

let sequence = 0

function createRunId(): string {
  sequence += 1
  return `${Date.now().toString(36)}${sequence.toString(36)}${randomBytes(2).toString('hex')}`
}

export function createUniqueUser(role: AuthUserRole = 'worker'): AuthUser {
  const runId = createRunId()
  const username = `e2e_${role}_${runId}`.slice(0, 32)

  if (!USERNAME_PATTERN.test(username)) {
    throw new Error('Generated E2E username does not match the application pattern.')
  }

  return {
    email: `e2e.${role}.${runId}@example.com`,
    username,
    password: `E2e-${randomBytes(18).toString('base64url')}`,
    displayName: `E2E ${role} ${runId}`,
  }
}
