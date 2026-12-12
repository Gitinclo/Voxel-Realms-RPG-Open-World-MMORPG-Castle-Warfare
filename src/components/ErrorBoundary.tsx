/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Voxel Realms UI ErrorBoundary caught an error:', error, info.componentStack);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleResetBoundary = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen w-full bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-2xl border border-amber-500/40 bg-slate-900/95 p-6 shadow-2xl">
          <div className="text-xs font-semibold uppercase tracking-widest text-amber-400">
            Voxel Realms Recovery Shield
          </div>
          <h1 className="mt-2 text-2xl font-bold text-white">Realm Viewport Interrupted</h1>
          <p className="mt-2 text-sm text-slate-300 leading-relaxed">
            A client-side rendering fault was isolated before it could corrupt your session. Your
            saved citadel progress and server ledger remain intact.
          </p>
          {this.state.errorMessage && (
            <div className="mt-4 rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 font-mono text-xs text-rose-300 break-words">
              {this.state.errorMessage}
            </div>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={this.handleResetBoundary}
              className="rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 hover:bg-slate-700 transition-colors cursor-pointer"
            >
              Try Resuming Realm
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
            >
              Reload Citadel
            </button>
          </div>
        </div>
      </div>
    );
  }
}
