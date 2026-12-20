import { navigate } from '../lib/router.ts'
import { useAppState } from '../state/AppState.tsx'
import { Sheet, useSheetClose } from './Sheet.tsx'
import { TripPickList } from './TripSwitch.tsx'

interface Props {
  onClose: () => void
}

function Body() {
  const app = useAppState()
  const close = useSheetClose()
  return (
    <TripPickList
      value={app.activeTrip}
      ariaLabel="Active trip"
      onPick={(v) => {
        app.setActiveTrip(v === 'all' ? null : v)
        close()
      }}
    />
  )
}

function Foot({ onClose }: Props) {
  const close = useSheetClose()
  return (
    <div class="actions">
      <button type="button" class="btn btn-primary" onClick={() => close(() => { onClose(); navigate('#/trips') })}>
        New trip
      </button>
    </div>
  )
}

export function TripPickerSheet({ onClose }: Props) {
  return (
    <Sheet id="trips" title="Active trip" onClose={onClose} footer={<Foot onClose={onClose} />}>
      <Body />
    </Sheet>
  )
}
