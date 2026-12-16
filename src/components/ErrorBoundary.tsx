import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  override render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && parsed.error) {
          friendly = `Database operation (${parsed.operationType}) failed: ${parsed.error}`;
        }
      } catch {
        // non-JSON message
      }

      return (
        <div
          className="min-h-screen flex items-center justify-center p-6 t-text"
          style={{ backgroundColor: 'var(--t-bg-solid)' }}
        >
          <div className="max-w-lg w-full t-card border rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold t-loss">Application Error</h2>
            <p className="text-sm t-text-muted break-words font-mono">{friendly}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-xs font-medium t-accent-btn rounded-lg transition-colors cursor-pointer"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
