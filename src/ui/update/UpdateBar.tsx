import { useEffect, useState } from 'preact/hooks'
import { Close } from '../Icons.tsx'
import { updater } from './updater.ts'
import './update.css'

/** "New version ready" row inside the app bar: covers nothing and never reloads by itself. */
export function UpdateBar() {
  const [ready, setReady] = useState(updater.isReady)
  useEffect(() => {
    const sync = () => setReady(updater.isReady())
    sync()
    return updater.subscribe(sync)
  }, [])
  return (
    <div role="status">
      {ready && (
        <div class="upd-bar">
          <span class="upd-text">New version ready</span>
          <button type="button" class="btn btn-primary upd-cta" onClick={updater.refresh}>
            Refresh
          </button>
          <button type="button" class="icon-btn" aria-label="Dismiss update" onClick={updater.dismiss}>
            <Close />
          </button>
        </div>
      )}
    </div>
  )
}
