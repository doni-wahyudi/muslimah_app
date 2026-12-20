import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorState } from './StateViews';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Safa runtime error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6">
          <ErrorState
            title="Halaman mengalami kendala tak terduga"
            description="Catatan lokal Anda tetap aman di perangkat. Silakan muat ulang halaman untuk melanjutkan."
            onRetry={() => {
              this.setState({ hasError: false });
              window.location.reload();
            }}
          />
        </div>
      );
    }
    return this.props.children;
  }
}
