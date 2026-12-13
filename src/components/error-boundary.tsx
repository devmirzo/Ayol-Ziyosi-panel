import { Component, type ErrorInfo, type ReactNode } from "react"

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("UI xatosi:", error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="flex min-h-svh items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-4 rounded-3xl bg-card p-6 text-center shadow-sm">
          <div className="text-5xl">⚠️</div>
          <h1 className="text-xl font-semibold">Kutilmagan xatolik</h1>
          <p className="break-words text-sm text-muted-foreground">{this.state.error.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="h-12 w-full rounded-2xl bg-primary text-[17px] font-medium text-primary-foreground"
          >
            Qayta yuklash
          </button>
        </div>
      </div>
    )
  }
}