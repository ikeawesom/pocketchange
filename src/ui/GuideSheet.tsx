import { money } from '../lib/money.ts'
import type { Currency } from '../data/schema.ts'
import { Chip } from './Chip.tsx'
import { Sheet } from './Sheet.tsx'

interface Props {
  currency: Currency
  onClose: () => void
}

export function GuideSheet({ currency, onClose }: Props) {
  const r = currency.cashRounding
  return (
    <Sheet id="guide" title={`${currency.name} - notes & coins`} onClose={onClose}>
      {currency.noteFormatHint && <p class="guide-hint">{currency.noteFormatHint}</p>}

      <ul class="guide-list" data-tour="guide-list">
        {currency.denominations.map((d) => (
          <li key={d.value} class="guide-item">
            <Chip denom={d} big />
            <div class="guide-text">
              <span class="muted guide-type">{d.type}</span>
              {d.hint && <p class="guide-note">{d.hint}</p>}
            </div>
          </li>
        ))}
      </ul>

      {currency.excluded.length > 0 && (
        <section>
          <h3 class="guide-h">Rarely seen</h3>
          <ul class="plain">
            {currency.excluded.map((x) => (
              <li key={x.label}>
                <strong>{x.label}</strong> - {x.reason}
              </li>
            ))}
          </ul>
        </section>
      )}

      {(r || currency.roundingNote) && (
        <section>
          <h3 class="guide-h">Rounding</h3>
          {r && (
            <p>
              Cash totals round {r.rule === 'up' ? 'up' : 'to the nearest'} {money(r.step, currency.code)}.
            </p>
          )}
          {currency.roundingNote && <p>{currency.roundingNote}</p>}
        </section>
      )}

      <section class="guide-foot">
        <h3 class="guide-h">Verified {currency.verifiedOn}</h3>
        {currency.provenanceNote && <p class="muted">{currency.provenanceNote}</p>}
        <ul class="plain">
          {currency.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener">
                {s.publisher}
              </a>{' '}
              <span class="muted">- {s.covers}</span>
            </li>
          ))}
        </ul>
      </section>
    </Sheet>
  )
}
