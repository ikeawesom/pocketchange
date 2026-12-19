import type { ComponentChildren } from 'preact'

export function EmptyState({ icon, title, text, action }: { icon: ComponentChildren; title: string; text?: string; action?: ComponentChildren }) {
  return (
    <div class="empty">
      <span class="empty-icon" aria-hidden="true">
        {icon}
      </span>
      <h2 class="empty-title">{title}</h2>
      {text && <p class="empty-text">{text}</p>}
      {action && <div class="actions">{action}</div>}
    </div>
  )
}
