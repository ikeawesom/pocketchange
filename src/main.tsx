import { render } from 'preact'
import '@fontsource/space-grotesk/latin-500.css'
import '@fontsource/space-grotesk/latin-700.css'
import '@fontsource/dm-sans/latin-400.css'
import '@fontsource/dm-sans/latin-500.css'
import '@fontsource/dm-sans/latin-700.css'
import '@fontsource/jetbrains-mono/latin-400.css'
import '@fontsource/jetbrains-mono/latin-700.css'
import './index.css'
import { App } from './app.tsx'
import { applyTheme, readTheme } from './lib/theme.ts'

applyTheme(readTheme())
render(<App />, document.getElementById('app')!)
