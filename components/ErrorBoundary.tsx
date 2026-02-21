
import * as React from 'react';

interface Props {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface State {
  hasError: boolean;
}

class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  public static getDerivedStateFromError(_: Error): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Uncaught error in component:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 border border-rose-500/20 rounded-xl p-4 text-center">
          <i className="fa-solid fa-triangle-exclamation text-rose-500 text-2xl mb-2"></i>
          <h3 className="text-rose-400 font-bold uppercase text-xs tracking-widest">Resonance Failure</h3>
          <p className="text-[10px] text-slate-500 mono mt-2 uppercase">The visualizer substrate has decoupled from the lattice.</p>
          <button 
            onClick={() => this.setState({ hasError: false })}
            className="mt-4 px-3 py-1 bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[9px] mono rounded hover:bg-rose-500/20 transition-all"
          >
            RE-INITIALIZE
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
