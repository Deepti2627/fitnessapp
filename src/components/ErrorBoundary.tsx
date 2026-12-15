import { Component, type ErrorInfo, type ReactNode } from 'react';
import { TriangleAlert } from 'lucide-react';

interface State { error: Error | null }

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('FitTrack error:', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="grid min-h-[60vh] place-items-center p-6">
        <div className="card max-w-md p-8 text-center">
          <TriangleAlert className="mx-auto mb-3 h-10 w-10 text-warn" />
          <h2 className="font-display text-xl font-semibold">Something went wrong</h2>
          <p className="mt-2 text-sm text-fg-muted">{this.state.error.message || 'An unexpected error occurred.'}</p>
          <div className="mt-6 flex justify-center gap-2">
            <button className="h-10 rounded-xl bg-ink-700 px-4 text-sm font-semibold" onClick={() => this.setState({ error: null })}>Try again</button>
            <button className="h-10 rounded-xl bg-lime-400 px-4 text-sm font-semibold text-on-accent" onClick={() => { window.location.href = '/dashboard'; }}>Go to dashboard</button>
          </div>
        </div>
      </div>
    );
  }
}
