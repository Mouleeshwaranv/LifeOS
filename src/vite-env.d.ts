/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_ANON_KEY: string
  readonly VITE_APP_ENV: 'development' | 'staging' | 'production' | 'test'
  readonly VITE_ENABLE_AI: 'true' | 'false'
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
