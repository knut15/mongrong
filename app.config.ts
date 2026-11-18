import type { ConfigContext, ExpoConfig } from 'expo/config';

// app.json에 Sentry 빌드 플러그인을 더한다(TASK-005). 조직·프로젝트 이름은 환경 변수에서 읽고,
// 소스맵 업로드 토큰은 플러그인이 SENTRY_AUTH_TOKEN에서 직접 읽는다(저장소에 두지 않는다).
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? 'MONGRONG',
  slug: config.slug ?? 'mongrong',
  plugins: [
    ...(config.plugins ?? []),
    [
      '@sentry/react-native/expo',
      { url: 'https://sentry.io/', organization: process.env.SENTRY_ORG, project: process.env.SENTRY_PROJECT },
    ],
  ],
});
