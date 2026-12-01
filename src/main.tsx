import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { ConfigErrorPage } from '@/app/pages/ConfigErrorPage'
import { assertEnv } from '@/config/env'

import '@/styles/globals.css'

async function bootstrap() {
  const container = document.getElementById('root')

  if (!container) {
    throw new Error('Root element #root was not found')
  }

  const root = createRoot(container)
  const envCheck = assertEnv()

  if (!envCheck.ok) {
    root.render(
      <StrictMode>
        <ConfigErrorPage message={envCheck.message} />
      </StrictMode>,
    )
    return
  }

  const { default: App } = await import('@/app/App')

  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

void bootstrap()
