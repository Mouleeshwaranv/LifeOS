/**
 * Captured in `onMutate` so late mutation callbacks invalidate only the cache
 * of the account that started the mutation.
 */
export interface OwnedMutationContext {
  ownerUserId: string | null
}
