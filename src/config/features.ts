/**
 * Compile-time feature flags. Runtime flags can be layered on later from a
 * database table without changing call sites.
 */
export const features = {
  aiAssistant: import.meta.env.VITE_ENABLE_AI === 'true',
  googleAuth: import.meta.env.VITE_ENABLE_GOOGLE_AUTH === 'true',
  commandPalette: true,
  threeD: true,
} as const

export type FeatureFlag = keyof typeof features

export function isFeatureEnabled(flag: FeatureFlag): boolean {
  return features[flag]
}
