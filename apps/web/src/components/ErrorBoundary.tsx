import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from './ui';

/**
 * Catches render errors (including a page chunk that failed to download) so one broken screen
 * doesn't blank the whole app. Give it a `resetKey` such as the current path so moving to another
 * page clears the error.
 */
export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, { error: Error | null }> {
  override state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  override componentDidUpdate(prev: { resetKey?: string }) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  override render() {
    if (!this.state.error) return this.props.children;
    const chunk = /dynamically imported module|Importing a module script failed|Loading chunk/i.test(this.state.error.message);
    return (
      <div role="alert" className="mx-auto my-16 max-w-md rounded-2xl border border-rule-strong bg-surface p-6 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-caution-500" aria-hidden />
        <h2 className="mt-3 text-xl">{chunk ? 'MediStore has been updated' : 'This page couldn’t be shown'}</h2>
        <p className="mt-2 text-sm text-ink-soft">
          {chunk
            ? 'Reload to get the latest version. Nothing you saved has been lost.'
            : 'Reload the page to try again. If it keeps happening, sign out and back in.'}
        </p>
        <Button className="mt-5" onClick={() => window.location.reload()}>
          Reload Page
        </Button>
      </div>
    );
  }
}
