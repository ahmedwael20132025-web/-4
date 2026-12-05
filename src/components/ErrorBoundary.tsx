import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'حدث خطأ غير متوقع.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Fahhemny UI boundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6" role="alert" aria-live="assertive">
          <div className="max-w-lg w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center shadow-sm">
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-3">
              عذراً، واجه التطبيق مشكلة غير متوقعة
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">
              لا تقلق، يمكنك إعادة تحميل الصفحة للمتابعة من حيث توقفت.
            </p>
            {this.state.message && (
              <pre className="text-xs text-start text-slate-500 dark:text-slate-400 mb-6 whitespace-pre-wrap break-words bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
                {this.state.message}
              </pre>
            )}
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors"
            >
              حاول مرة أخرى / Retry
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
