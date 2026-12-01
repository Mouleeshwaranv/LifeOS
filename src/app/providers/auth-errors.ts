/**
 * User-facing messages for optional OAuth providers.
 *
 * Supabase returns a raw 400 when a provider is not enabled for the project:
 * "Unsupported provider: provider is not enabled". That message leaks
 * implementation detail and gives the user no path forward, so it is mapped to
 * actionable copy before it reaches the UI.
 */

export const GOOGLE_AUTH_DISABLED_MESSAGE =
  'Google sign-in is turned off for this build. Use your email and password instead.'

export const GOOGLE_PROVIDER_NOT_CONFIGURED_MESSAGE =
  'Google sign-in is not enabled for this Supabase project yet. Enable the Google provider under Authentication → Providers, or continue with email and password.'

const PROVIDER_NOT_ENABLED = /provider is not enabled|unsupported provider/i

export function mapGoogleAuthError(message: string): string {
  if (PROVIDER_NOT_ENABLED.test(message)) {
    return GOOGLE_PROVIDER_NOT_CONFIGURED_MESSAGE
  }

  return message
}
