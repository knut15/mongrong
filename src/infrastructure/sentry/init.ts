import * as Sentry from '@sentry/react-native';

import type { ErrorReporter } from '../../application';
import { scrubBreadcrumb, scrubEvent } from './scrub';
import { SentryErrorReporter } from './sentry-reporter';

// Sentry 초기화(REQ-009, AC-019). DSN은 EXPO_PUBLIC_SENTRY_DSN에서만 읽고, 없으면 보고를 끈다.
// 저장된 선택을 읽은 뒤 bootstrap(src/app/_layout.tsx)이 setReporting으로 켜고 끈다(crash-report-toggle).

export type SentryEnv = { dsn: string | undefined; isDev: boolean };

// 보고를 보낼지 여부. 끄면 beforeSend·beforeSendTransaction이 이벤트를 버린다
let enabled = true;

export function sentryOptions(env: SentryEnv): Sentry.ReactNativeOptions {
  const dsn = env.dsn?.trim() || undefined;
  return {
    dsn,
    enabled: dsn !== undefined,
    sendDefaultPii: false,
    tracesSampleRate: env.isDev ? 1.0 : 0.1,
    beforeSend: (event) => (enabled ? scrubEvent(event) : null),
    beforeSendTransaction: (event) => (enabled ? scrubEvent(event) : null),
    beforeBreadcrumb: (crumb) => scrubBreadcrumb(crumb),
  };
}

// init 전에 보고하면 SDK가 버린다
export const sentryReporter: ErrorReporter = new SentryErrorReporter(Sentry);

let running = false;

/** 선택을 적용한다. 켜면 Sentry가 꺼져 있을 때 init, 끄면 close로 네이티브 SDK까지 닫는다.
 *  beforeSend만으로는 세션·네이티브 충돌·대기 중 보고·SDK 내부 오류가 걸러지지 않는다 */
export function setReporting(env: SentryEnv, on: boolean): void {
  enabled = on;
  if (on && !running) {
    running = true;
    Sentry.init(sentryOptions(env));
  } else if (!on && running) {
    running = false;
    void Sentry.close();
  }
}

export const wrapWithSentry = Sentry.wrap;
