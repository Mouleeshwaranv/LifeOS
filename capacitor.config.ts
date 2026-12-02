import type { CapacitorConfig } from '@capacitor/cli'

/**
 * Capacitor wrapper configuration.
 *
 * The Android app loads the production Vite bundle from `dist` through the
 * local server (`https://localhost`), so the browser build and the APK share
 * the same code, router and Supabase client.
 */
const config: CapacitorConfig = {
  appId: 'com.lifeos.app',
  appName: 'LifeOS',
  webDir: 'dist',
  android: {
    // Never allow plaintext HTTP inside the WebView. Supabase is HTTPS-only.
    allowMixedContent: false,
  },
  plugins: {
    SystemBars: {
      // Pad the WebView for older Android System WebView builds and let modern
      // builds use the viewport-fit=cover safe-area insets declared in index.html.
      insetsHandling: 'native',
      initialViewportFitValueHint: 'cover',
      // Light status/navigation icons for the dark-only LifeOS theme.
      style: 'DARK',
    },
  },
}

export default config
