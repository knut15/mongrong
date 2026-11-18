// Sentry 소스맵이 원본 파일·줄을 가리키도록 Sentry의 Expo metro 설정을 쓴다(TASK-005).
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

module.exports = getSentryExpoConfig(__dirname);
