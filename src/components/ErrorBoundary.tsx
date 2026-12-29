import React, { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public declare props: ErrorBoundaryProps;
  public state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(message);
      if (parsed && typeof parsed.error === 'string') {
        message = parsed.error;
      }
    } catch {
      // Not a structured JSON error
    }
    return { hasError: true, errorMessage: message };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Application ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F1E6] text-[#20241F] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border-2 border-[#1E2B22] rounded-2xl p-6 shadow-[6px_6px_0px_0px_rgba(30,43,34,1)] space-y-4">
            <div className="flex items-center gap-2 text-[#7E2F32]">
              <AlertTriangle className="w-5 h-5" />
              <h2 className="font-oswald font-bold text-lg uppercase">
                Something went wrong
              </h2>
            </div>
            <p className="text-xs font-mono-plex text-[#585B52] break-words">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 bg-[#1E2B22] hover:bg-[#2B3A2E] text-white px-4 py-2 rounded-lg text-xs font-oswald font-bold uppercase tracking-wider cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#E8A93A]" />
              <span>Reload Page</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
