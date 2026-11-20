// Sentry 공통 정리 함수(REQ-009, AC-018). beforeSend·beforeBreadcrumb에 넣는다.
// sentry-observability 스킬의 정리 함수에 이 앱의 규칙(사진 파일 주소, EXIF·GPS, 기기 이름, IP)을 더했다.
// SDK 타입을 쓰지 않는 평범한 객체 함수라 단위 테스트로 확인한다.

const SENSITIVE_KEY =
  /pass(word)?|secret|token|authorization|cookie|session|api[-_]?key|email|phone|exif|gps|latitude|longitude|location|^uri$|filename|file_?path|ip_address|device_?name/i;
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const BEARER = /\b(bearer|token)\s+[A-Za-z0-9._~+/=-]{8,}/gi;
/** 사진·파일 주소. 앱 코드 경로(스택 프레임의 app:///, 번들 경로)는 남긴다 */
const FILE_URI = /\b(?:file|ph|assets-library|content):\/\/[^\s"')]+/gi;
const DEVICE_PATH = /\/(?:var\/mobile|private\/var\/mobile|Users\/[^/\s]+\/Library\/Developer\/CoreSimulator)\/[^\s"')]+/g;
const IPV4 = /\b\d{1,3}(?:\.\d{1,3}){3}\b/g;

export function scrubValue(value: unknown, depth = 0): unknown {
  if (depth > 8) return '[depth]';
  if (typeof value === 'string') {
    return value
      .replace(FILE_URI, '[file]')
      .replace(DEVICE_PATH, '[file]')
      .replace(EMAIL, '[email]')
      .replace(BEARER, '$1 [token]')
      .replace(IPV4, '[ip]');
  }
  if (Array.isArray(value)) return value.map((v) => scrubValue(v, depth + 1));
  if (value && typeof value === 'object') {
    // 스택 프레임의 파일 이름은 앱 번들 경로라 남겨야 소스맵이 붙는다(sentry-connect REQ-002). 값 안의 사진·기기 경로는 위에서 지운다
    const frame = 'lineno' in value || 'colno' in value || 'in_app' in value;
    const keep = (k: string) => frame && (k === 'filename' || k === 'abs_path');
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, SENSITIVE_KEY.test(k) && !keep(k) ? '[filtered]' : scrubValue(v, depth + 1)]),
    );
  }
  return value;
}

type EventLike = {
  user?: { id?: string | number };
  request?: unknown;
  contexts?: { device?: object };
  server_name?: string;
};

export function scrubEvent<T extends EventLike>(event: T): T {
  const user = event.user?.id !== undefined ? { id: String(event.user.id) } : undefined;
  const device = event.contexts?.device ? { ...event.contexts.device, name: undefined } : undefined;
  const contexts = event.contexts ? { ...event.contexts, ...(device ? { device } : {}) } : undefined;
  const cleaned = scrubValue({ ...event, user: undefined, request: undefined, server_name: undefined, contexts }) as T;
  return { ...cleaned, ...(user ? { user } : {}) } as T;
}

export function scrubBreadcrumb<T extends { message?: string; data?: Record<string, unknown> }>(crumb: T): T | null {
  return {
    ...crumb,
    message: crumb.message ? (scrubValue(crumb.message) as string) : crumb.message,
    data: crumb.data ? (scrubValue(crumb.data) as Record<string, unknown>) : crumb.data,
  };
}
