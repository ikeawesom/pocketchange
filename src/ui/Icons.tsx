// Inline SVG icons (no icon library). All inherit currentColor.
import type { JSX } from 'preact'

function Svg(props: { children: JSX.Element | JSX.Element[]; size?: number; sw?: number }) {
  const s = props.size ?? 24
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width={props.sw ?? 2}
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {props.children}
    </svg>
  )
}

export const ChevronDown = () => (
  <Svg size={18}>
    <path d="M6 9l6 6 6-6" />
  </Svg>
)
export const Guide = () => (
  <Svg>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7" />
    <path d="M12 17h.01" />
  </Svg>
)
export const WalletIcon = () => (
  <Svg>
    <path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11" />
    <path d="M16 13.5h.01" />
  </Svg>
)
export const SettingsIcon = () => (
  <Svg>
    <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="8" cy="17" r="2" />
  </Svg>
)
export const Close = () => (
  <Svg>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
)
export const Backspace = () => (
  <Svg>
    <path d="M9 5h10a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z" />
    <path d="M12.5 9.5l5 5M17.5 9.5l-5 5" />
  </Svg>
)
export const PayIcon = () => (
  <Svg>
    <rect x="3" y="7" width="18" height="11" rx="2" />
    <circle cx="12" cy="12.5" r="2.5" />
    <path d="M6 4h12" />
  </Svg>
)
export const TripsIcon = () => (
  <Svg>
    <path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z" />
    <circle cx="12" cy="10" r="2" />
  </Svg>
)

export const BackIcon = () => (
  <Svg sw={1.8}>
    <path d="M15 18l-6-6 6-6" />
  </Svg>
)

export const ChevronLeft = () => (
  <Svg sw={1.8}>
    <path d="M15 18l-6-6 6-6" />
  </Svg>
)

export const ChevronRight = () => (
  <Svg sw={1.8}>
    <path d="M9 18l6-6-6-6" />
  </Svg>
)

export const PlusIcon = () => (
  <Svg sw={1.8}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
)

export const TopUp = () => (
  <Svg sw={1.8}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
)

export const Pencil = () => (
  <Svg sw={1.8}>
    <path d="M4 20h4L19 9a2.1 2.1 0 00-3-3L5 17z" />
  </Svg>
)

export const Edit = () => (
  <Svg sw={1.8}>
    <path d="M4 20h4L19 9a2.1 2.1 0 00-3-3L5 17z" />
  </Svg>
)

export const Trash = () => (
  <Svg sw={1.8}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 001 1h8a1 1 0 001-1l1-12M9 7V4h6v3" />
  </Svg>
)

export const Food = () => (
  <Svg sw={1.8}>
    <path d="M7 3v8M5 3v5a2 2 0 004 0V3M7 11v10M17 21V3c-2 1.5-3 4-3 7v4h3" />
  </Svg>
)

export const Transport = () => (
  <Svg sw={1.8}>
    <path d="M5 16V8a3 3 0 013-3h8a3 3 0 013 3v8M4 16h16M7 16v3M17 16v3M8 12h.01M16 12h.01" />
  </Svg>
)

export const Shopping = () => (
  <Svg sw={1.8}>
    <path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2" />
  </Svg>
)

export const Stay = () => (
  <Svg sw={1.8}>
    <path d="M3 19V6M3 15h18v4M21 15v-3a3 3 0 00-3-3h-7v6M7 12h.01" />
  </Svg>
)

export const Other = () => (
  <Svg sw={1.8}>
    <path d="M3 12V4h8l10 10-8 8z" /><path d="M7.5 8.5h.01" />
  </Svg>
)

export const Tag = () => (
  <Svg sw={1.8}>
    <path d="M3 12V4h8l10 10-8 8z" /><path d="M7.5 8.5h.01" />
  </Svg>
)

export const Receipt = () => (
  <Svg sw={1.8}>
    <path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" />
  </Svg>
)

export const Info = () => (
  <Svg sw={1.8}>
    <circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" />
  </Svg>
)

export const AlertIcon = () => (
  <Svg>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5v5M12 16h.01" />
  </Svg>
)

export const EmptyWalletIcon = () => (
  <Svg>
    <path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11" />
    <path d="M16 13.5h.01" />
    <path d="M3 3l18 18" />
  </Svg>
)

export const SuitcaseIcon = () => (
  <Svg>
    <rect x="3" y="7" width="18" height="13" rx="2" />
    <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M8 7v13M16 7v13" />
  </Svg>
)

export const SwitchIcon = () => (
  <Svg size={18}>
    <path d="M8 9l4-4 4 4M8 15l4 4 4-4" />
  </Svg>
)

export const CheckIcon = () => (
  <Svg>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
)
