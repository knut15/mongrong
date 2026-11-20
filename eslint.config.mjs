// https://docs.expo.dev/guide/using-eslint/
import { defineConfig } from 'eslint/config';
import expoConfig from 'eslint-config-expo/flat.js';

import architecture from './eslint.architecture.mjs';
import design from './eslint.design.mjs';
import noAny from './eslint.no-any.mjs';

// 두 템플릿은 각자 로컬 플러그인 규칙(architecture/*, design/*)을 써서 서로 덮어쓰지 않는다. 그대로 펼쳐 넣는다.
export default defineConfig([
  expoConfig,
  { ignores: ['dist/*', '.expo/*', 'ios/*', 'android/*', 'docs/**'] },
  ...architecture,
  ...design,
  ...noAny,
]);
