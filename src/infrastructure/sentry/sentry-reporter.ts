import type { ErrorContext, ErrorReporter } from '../../application';

// ErrorReporter 포트의 Sentry 구현. SDK 함수는 주입받아 테스트에서 가짜로 바꾼다.

export type SentryLike = {
  captureException(error: unknown, hint?: { level?: ErrorContext['level']; tags?: Record<string, string> }): string;
};

export class SentryErrorReporter implements ErrorReporter {
  private readonly sentry: SentryLike;
  constructor(sentry: SentryLike) {
    this.sentry = sentry;
  }
  report(error: unknown, context: ErrorContext): void {
    this.sentry.captureException(error, { level: context.level ?? 'error', tags: { feature: context.feature } });
  }
}
