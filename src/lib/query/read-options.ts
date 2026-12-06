/**
 * Options passed by user-scoped query hooks to read APIs.
 */
export interface UserReadOptions {
  /** TanStack Query's abort signal, forwarded to Supabase. */
  signal?: AbortSignal
  /**
   * The user that owned the query key when the request started. If the
   * Supabase session has changed by the time the request runs, the API rejects
   * instead of caching another account's data under the old key.
   */
  expectedUserId?: string
}
