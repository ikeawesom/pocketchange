import { Component, type ComponentChildren } from 'preact'
import './update/update.css'

/** Last-resort crash screen instead of a blank page. Everything saved is in localStorage, so a reload loses nothing. */
export class ErrorBoundary extends Component<{ children: ComponentChildren }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main class="crash">
        <h1>Something went wrong</h1>
        <p>Your trips, payments and wallet are still on this phone. Reload to carry on.</p>
        <button type="button" class="btn btn-primary" onClick={() => location.assign('/')}>
          Reload
        </button>
      </main>
    )
  }
}
