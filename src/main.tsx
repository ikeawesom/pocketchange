import { render } from 'preact'
import '@fontsource/dm-sans/latin-400.css'
import '@fontsource/dm-sans/latin-500.css'
import '@fontsource/dm-sans/latin-700.css'
import '@fontsource/jetbrains-mono/latin-400.css'
import '@fontsource/jetbrains-mono/latin-700.css'
import './index.css'
import { App } from './app.tsx'
import { ErrorBoundary } from './ui/ErrorBoundary.tsx'
import { updater } from './ui/update/updater.ts'
import { countVisit } from './lib/analytics.ts'
import { applyTheme, readTheme } from './lib/theme.ts'

applyTheme(readTheme())
render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
  document.getElementById('app')!,
)
void updater.start()
countVisit()
