import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Soréa ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#221F1D] text-[#FAF6F0] flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-2xl border border-[#FAF6F0]/15 bg-[#1B1816] p-8 space-y-4">
            <h1 className="font-display text-2xl font-bold">Something went wrong</h1>
            <p className="text-sm text-[#FAF6F0]/75 leading-relaxed">
              We hit an unexpected issue while rendering this view. Your session data remains safe.
            </p>
            <p className="font-data text-xs text-[#F4A236] break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="px-5 py-2.5 rounded-lg bg-[#E85D3F] text-[#FAF6F0] text-sm font-semibold hover:bg-[#d65033] transition-colors cursor-pointer"
            >
              Return to Soréa Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
