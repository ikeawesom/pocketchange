interface Props {
  totalText: string
  onOpen: () => void
}

export function LowCashBar({ totalText, onOpen }: Props) {
  return (
    <button type="button" class="low-bar" onClick={onOpen}>
      Cash is running low - {totalText} left
    </button>
  )
}
