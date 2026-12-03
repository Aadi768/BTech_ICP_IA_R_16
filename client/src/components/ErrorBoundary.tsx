import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected UI error occurred.' };
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div data-proctor="1" className="min-h-[50vh] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#1E293B] border border-[#334155] rounded-lg p-6 text-center space-y-4">
            <AlertTriangle className="w-8 h-8 text-[#EF4444] mx-auto" />
            <h2 className="text-lg font-semibold text-[#E2E8F0]">Something went wrong</h2>
            <p className="text-sm text-[#94A3B8]">{this.state.message}</p>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#6366F1] text-white text-sm font-medium hover:bg-[#5558E3]"
            >
              <RotateCcw className="w-4 h-4" />
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
