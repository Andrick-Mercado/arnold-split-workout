import { Component, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'

/** Keeps the navigation usable when one page fails to load or crashes. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="py-16 text-center">
        <h1 className="font-bold text-2xl">This page could not be shown</h1>
        <p className="mt-2 mb-6 text-muted-foreground">Your saved data has not been changed.</p>
        <Button size="lg" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </div>
    )
  }
}
