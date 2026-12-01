/**
 * Single source of truth for post-authentication redirects.
 *
 * Supabase requires every redirect target to be an absolute URL on an
 * allow-listed origin. Building them from `window.location.origin` keeps
 * development (127.0.0.1:5173), preview deployments and production working
 * without a hard-coded host.
 */

export const AUTH_CALLBACK_PATH = '/auth/callback'

export const DEFAULT_AUTH_DESTINATION = '/dashboard'

/**
 * Absolute URL that Supabase should return the browser to after it verifies an
 * email link (signup, resend, recovery) or an OAuth consent screen.
 */
export function getAuthRedirectUrl(
  next: string = DEFAULT_AUTH_DESTINATION,
  origin: string = window.location.origin,
): string {
  const url = new URL(AUTH_CALLBACK_PATH, origin)
  url.searchParams.set('next', next)
  return url.toString()
}

/**
 * Only internal absolute paths are valid destinations. This blocks open
 * redirects such as `?next=https://evil.example` or `//evil.example`.
 */
export function getSafeNextPath(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return DEFAULT_AUTH_DESTINATION
  }

  return raw
}
