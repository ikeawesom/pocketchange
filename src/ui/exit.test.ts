import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSheetCloser, runExit } from './exit.ts'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('createSheetCloser (Sheet close button, backdrop, Esc)', () => {
  it('calls onClose only after the exit delay, applying the closing state first', () => {
    const onClose = vi.fn()
    const setClosing = vi.fn()
    const c = createSheetCloser(() => onClose, setClosing, () => 280)
    c.request()
    expect(setClosing).toHaveBeenCalledOnce()
    expect(onClose).not.toHaveBeenCalled()
    vi.advanceTimersByTime(279)
    expect(onClose).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('closes immediately with reduced motion (delay 0)', () => {
    const onClose = vi.fn()
    createSheetCloser(() => onClose, vi.fn(), () => 0).request()
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('useSheetClose()(after) path: runs after instead of onClose, once, ignoring repeats', () => {
    const onClose = vi.fn()
    const after = vi.fn()
    const c = createSheetCloser(() => onClose, vi.fn(), () => 280)
    c.request(after)
    c.request(after)
    vi.advanceTimersByTime(280)
    expect(after).toHaveBeenCalledOnce()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('dispose cancels a pending close', () => {
    const onClose = vi.fn()
    const c = createSheetCloser(() => onClose, vi.fn(), () => 280)
    c.request()
    c.dispose()
    vi.advanceTimersByTime(500)
    expect(onClose).not.toHaveBeenCalled()
  })
})

describe('runExit (Toast leave)', () => {
  it('applies the leave state before onDismiss, which fires after the delay', () => {
    const order: string[] = []
    runExit(() => order.push('leaving'), 180, () => order.push('dismiss'))
    expect(order).toEqual(['leaving'])
    vi.advanceTimersByTime(180)
    expect(order).toEqual(['leaving', 'dismiss'])
  })
})
