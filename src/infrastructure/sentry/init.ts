import * as Sentry from '@sentry/react-native';

import type { ErrorReporter } from '../../application';
import { scrubBreadcrumb, scrubEvent } from './scrub';
import { SentryErrorReporter } from './sentry-reporter';

// Sentry 초기화(REQ-009, AC-019). DSN은 EXPO_PUBLIC_SENTRY_DSN에서만 읽고, 없으면 보고를 끈다.
// bootstrap(src/app/_layout.tsx)이 앱 시작 때 한 번 부른다.

export type SentryEnv = { dsn: string | undefined; isDev: boolean };

export function sentryOptions(env: SentryEnv): Sentry.ReactNativeOptions {
  const dsn = env.dsn?.trim() || undefined;
  return {
    dsn,
    enabled: dsn !== undefined,
    sendDefaultPii: false,
    tracesSampleRate: env.isDev ? 1.0 : 0.1,
    beforeSend: (event) => scrubEvent(event),
    beforeBreadcrumb: (crumb) => scrubBreadcrumb(crumb),
  };
}

let reporter: ErrorReporter | null = null;

export function initSentry(env: SentryEnv): ErrorReporter {
  if (!reporter) {
    Sentry.init(sentryOptions(env));
    reporter = new SentryErrorReporter(Sentry);
  }
  return reporter;
}

export const wrapWithSentry = Sentry.wrap;
