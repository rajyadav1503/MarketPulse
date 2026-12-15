import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('UI error boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="card max-w-md w-full p-8 text-center">
            <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center text-xl font-bold">!</div>
            <h1 className="text-lg font-semibold text-navy-900">Something went wrong</h1>
            <p className="mt-2 text-sm text-slate-500">{this.state.error?.message || 'An unexpected error occurred.'}</p>
            <button className="mt-6 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700" onClick={() => window.location.reload()}>
              Reload application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
