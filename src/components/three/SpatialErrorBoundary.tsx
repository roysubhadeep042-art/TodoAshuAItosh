import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  onResetToTasks: () => void;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class SpatialErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'WebGL spatial engine encountered an error.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Spatial engine error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto mt-16 max-w-md px-4 text-center">
          <div className="obsidian-card rounded-2xl border border-[#FF5500]/40 p-6">
            <h2 className="font-mono-telemetry text-sm font-semibold text-[#FF5500]">
              SPATIAL ENGINE UNAVAILABLE
            </h2>
            <p className="mt-2 text-xs text-zinc-400">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                this.props.onResetToTasks();
              }}
              className="mt-4 cursor-pointer rounded-xl bg-[#00E5FF] px-4 py-2 text-xs font-semibold text-[#040202]"
            >
              Return to 2D Tasks
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
