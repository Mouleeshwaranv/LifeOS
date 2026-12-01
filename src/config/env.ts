import { z } from 'zod'

/**
 * Public, browser-safe environment. Only the Supabase URL and anon key are
 * exposed. Service-role keys and the Gemini key live in Supabase secrets.
 */
export const envSchema = z.object({
  VITE_SUPABASE_URL: z
    .string()
    .url('VITE_SUPABASE_URL must be a valid URL (e.g. https://xyz.supabase.co)'),
  VITE_SUPABASE_ANON_KEY: z
    .string()
    .min(20, 'VITE_SUPABASE_ANON_KEY looks too short to be a Supabase anon key'),
  VITE_APP_ENV: z.enum(['development', 'staging', 'production', 'test']).default('development'),
  VITE_ENABLE_AI: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  /**
   * Google OAuth is optional and off by default. Turning it on only renders the
   * button; the provider must also be enabled in the Supabase project.
   */
  VITE_ENABLE_GOOGLE_AUTH: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
})

export type AppEnv = z.infer<typeof envSchema>

let cachedEnv: AppEnv | null = null

export function parseEnv(source: Record<string, unknown>): AppEnv {
  return envSchema.parse(source)
}

export function getEnv(): AppEnv {
  if (!cachedEnv) {
    cachedEnv = parseEnv(import.meta.env as Record<string, unknown>)
  }
  return cachedEnv
}

export type EnvCheck = { ok: true; env: AppEnv } | { ok: false; message: string }

export function assertEnv(): EnvCheck {
  try {
    return { ok: true, env: getEnv() }
  } catch (error) {
    const message =
      error instanceof z.ZodError
        ? error.issues
            .map((issue) => `${issue.path.join('.') || 'environment'}: ${issue.message}`)
            .join('\n')
        : error instanceof Error
          ? error.message
          : 'Unknown environment validation error'

    return { ok: false, message }
  }
}
