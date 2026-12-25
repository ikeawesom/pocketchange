import { inject } from '@vercel/analytics'

/** Tracked launch links: /r/<code>, e.g. /r/cs-awesom. They open the app; the code is only for analytics. */
export const REF_PATH = /^\/r\/[a-z0-9-]{1,40}\/?$/

/** The only path ever sent for an entry: the /r/ code, or the home page. */
export function visitPath(pathname: string): string {
  return REF_PATH.test(pathname) ? pathname.replace(/\/$/, '') : '/'
}

/** Rewrites the first page view to origin + path, and drops every later one. */
export function onceAs(path: string) {
  let sent = false
  return <T extends { url: string }>(event: T): T | null => {
    if (sent) return null
    sent = true
    return { ...event, url: new URL(event.url).origin + path }
  }
}

/**
 * Counts one anonymous, cookieless visit per launch (Vercel Web Analytics, same origin). The hash holds
 * trip ids, so only visitPath() is sent. Runs on Vercel builds only: a local build has no such script.
 */
export function countVisit(): void {
  const path = visitPath(location.pathname)
  // A reload or a bookmark must not count the launch link again.
  if (location.pathname !== '/') history.replaceState(null, '', '/' + location.hash)
  if (__BUILD__ === 'dev' || !navigator.onLine) return
  inject({ mode: 'production', beforeSend: onceAs(path) })
}
