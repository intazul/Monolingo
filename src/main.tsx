import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/dm-sans/700.css';
import '@fontsource/fraunces/600.css';
import '@fontsource/fraunces/700.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';
import {Component, type ErrorInfo, type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<{children: ReactNode}, ErrorBoundaryState> {
  state: ErrorBoundaryState = {hasError: false, message: ''};

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering issue occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Monolingua UI error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#F4F6FA] text-slate-900 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl bg-white p-6 shadow-xl space-y-4 text-center">
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Monolingua
            </h1>
            <p className="text-sm text-slate-600">{this.state.message}</p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-semibold hover:bg-emerald-600 transition-colors cursor-pointer"
              >
                Reload Studio
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

let inIframe = false;
try {
  inIframe = window.self !== window.top;
} catch {
  inIframe = true;
}

if (typeof window !== 'undefined' && 'serviceWorker' in navigator && (import.meta.env.PROD || !inIframe)) {
  try {
    registerSW({
      immediate: true,
      onOfflineReady() {
        window.dispatchEvent(new CustomEvent('monolingua:offline-ready'));
      },
      onNeedReload() {
        if (!inIframe) {
          window.location.reload();
        }
      },
      onRegisterError() {
        // Ignore registration rejections in restricted iframe or preview contexts
      },
    });
  } catch {
    // Ignore synchronous service worker registration errors
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  );
}
