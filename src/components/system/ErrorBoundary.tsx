import { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = { children: ReactNode };
type State = { hasError: boolean; message: string };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): State {
    return { hasError: true, message: error instanceof Error ? error.message : String(error) };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('app crashed', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div dir="rtl" className="flex min-h-screen items-center justify-center bg-ink px-6 py-16 text-center">
        <div className="glass-strong w-full max-w-xl rounded-3xl p-10">
          <h1 className="font-display text-3xl tracking-[0.3em] text-snow">TASAMI</h1>
          <p className="mt-4 text-sm leading-relaxed text-silver-300">
            حدث خطأ غير متوقع أثناء تشغيل الصفحة. جرّب تحديث الصفحة.
          </p>
          <p dir="ltr" className="mt-3 text-xs text-silver-500">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-8 rounded-full border hairline px-6 py-2.5 text-sm text-snow transition hover:bg-white/5"
          >
            تحديث الصفحة
          </button>
        </div>
      </div>
    );
  }
}
