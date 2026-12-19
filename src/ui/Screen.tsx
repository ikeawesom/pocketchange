import type { ComponentChildren } from 'preact'

/** Route frame: the bar and ONE scroll body as direct children of `.app` (the bar is never inside a scroller). */
export function Screen({ bar, class: cls, children }: { bar: ComponentChildren; class?: string; children?: ComponentChildren }) {
  return (
    <>
      {bar}
      <main class={cls ? `main ${cls}` : 'main'}>{children}</main>
    </>
  )
}
