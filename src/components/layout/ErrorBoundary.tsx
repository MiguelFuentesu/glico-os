import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  moduleName: string;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Error inesperado en el módulo.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Log module boundary failure without any sensitive user payload or credentials
    console.error(`[ErrorBoundary:${this.props.moduleName}]`, error.name, info.componentStack);
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="rounded-2xl border border-alert/40 bg-surface p-5 text-textPrimary"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-alert" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-semibold text-textPrimary">
                Error recuperable en {this.props.moduleName}
              </h3>
              <p className="mt-1 text-sm text-textMuted">{this.state.errorMessage}</p>
              <button
                type="button"
                onClick={this.handleRetry}
                className="cockpit-transition mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-elevated px-4 py-2 text-sm font-semibold text-textPrimary border border-borderSubtle hover:border-accentPrimary/60"
              >
                <RotateCcw className="h-4 w-4 text-accentPrimary" aria-hidden="true" />
                Reintentar módulo
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
