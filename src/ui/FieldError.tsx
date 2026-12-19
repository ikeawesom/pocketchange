import type { ComponentChildren } from 'preact'
import { AlertIcon } from './Icons.tsx'

export function FieldError({ children }: { children: ComponentChildren }) {
  return (
    <p class="field-error" role="alert">
      <AlertIcon />
      <span>{children}</span>
    </p>
  )
}
