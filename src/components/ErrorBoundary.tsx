import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Short label used in the fallback, e.g. "Trade setup". */
  name: string;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`[${this.props.name}]`, error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="glass-card rounded-2xl p-5 border border-bear/30">
        <div className="flex items-start gap-3">
          <AlertTriangle size={18} className="text-bear shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-text-primary">{this.props.name} could not be displayed</h3>
            <p className="text-xs text-text-secondary">
              {this.state.error.message || 'An unexpected error occurred while rendering this section.'}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ error: null })}
              className="text-[11px] font-semibold text-gold hover:underline"
            >
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }
}
