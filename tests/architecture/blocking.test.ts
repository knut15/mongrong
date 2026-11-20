/**
 * @jest-environment node
 */
// 아키텍처 검사가 실제 위반을 막는지 확인한다(TASK-001).
// fixture는 작업 공간 밖 임시 폴더에 만들고 node_modules만 링크한다. 실행 중 저장소 파일이 바뀌지 않게 하려는 것이다.
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const repo = join(__dirname, '..', '..');
const configFiles = ['package.json', 'tsconfig.json', 'tsconfig.core.json', 'architecture.config.cjs', '.dependency-cruiser.cjs', 'eslint.config.mjs', 'eslint.architecture.mjs', 'eslint.design.mjs', 'eslint.no-any.mjs', 'design.config.cjs'];

let dir: string;

function fixture(files: Record<string, string>) {
  dir = mkdtempSync(join(tmpdir(), 'mongrong-arch-'));
  for (const f of configFiles) cpSync(join(repo, f), join(dir, f));
  cpSync(join(repo, 'scripts'), join(dir, 'scripts'), { recursive: true });
  symlinkSync(join(repo, 'node_modules'), join(dir, 'node_modules'), 'dir');
  const base = {
    'src/domain/index.ts': 'export const double = (n: number): number => n * 2;\n',
    'src/application/index.ts': "import { double } from '../domain';\nexport const quad = (n: number): number => double(double(n));\n",
    'src/infrastructure/index.ts': "import { quad } from '../application';\nexport const run = (): number => quad(1);\n",
    'src/app/index.tsx': "import { run } from '../infrastructure';\nexport default function Index() { return run(); }\n",
  };
  for (const [path, text] of Object.entries({ ...base, ...files })) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
}

const arch = () => spawnSync(process.execPath, ['scripts/check-architecture.mjs'], { cwd: dir, encoding: 'utf8' });
const lint = (file: string) =>
  spawnSync(process.execPath, [join(repo, 'node_modules/eslint/bin/eslint.js'), file], { cwd: dir, encoding: 'utf8' });

afterEach(() => rmSync(dir, { recursive: true, force: true }));

test('정상 구조는 통과한다', () => {
  fixture({});
  const r = arch();
  expect(r.stderr).toBe('');
  expect(r.status).toBe(0);
});

test('domain이 infrastructure를 import하면 실패한다', () => {
  fixture({ 'src/domain/index.ts': "import { run } from '../infrastructure';\nexport const double = (n: number): number => n * 2 + run();\n" });
  const r = arch();
  expect(r.status).not.toBe(0);
  expect(r.stderr).toMatch(/src\/domain\/index\.ts -> src\/infrastructure\/index\.ts/);
});

test('domain이 react-native를 import하면 실패한다', () => {
  fixture({ 'src/domain/index.ts': "import { Platform } from 'react-native';\nexport const double = (n: number): number => (Platform.OS ? n * 2 : n);\n" });
  const r = arch();
  expect(r.status).not.toBe(0);
  expect(r.stderr).toMatch(/src\/domain\/index\.ts -> .*react-native/);
});

test('domain의 Date.now()는 ESLint 오류다', () => {
  fixture({ 'src/domain/index.ts': 'export const double = (n: number): number => n * 2 + Date.now();\n' });
  const r = lint('src/domain/index.ts');
  expect(r.status).not.toBe(0);
  expect(r.stdout).toMatch(/Inject a clock/);
});

test('디자인 템플릿과 함께 써도 domain의 new Date() 금지가 남는다(architecture/core-syntax)', () => {
  fixture({ 'src/domain/index.ts': 'export const year = (): number => new Date().getFullYear();\n' });
  const r = lint('src/domain/index.ts');
  expect(r.status).not.toBe(0);
  expect(r.stdout).toMatch(/Inject a clock; explicit Date values are allowed/);
  expect(r.stdout).toMatch(/architecture\/core-syntax/);
});

test('domain의 Math.random()과 fetch는 ESLint 오류다', () => {
  fixture({ 'src/domain/index.ts': 'export const pick = (): number => Math.random();\nexport const load = (): Promise<unknown> => fetch("x");\n' });
  const r = lint('src/domain/index.ts');
  expect(r.status).not.toBe(0);
  expect(r.stdout).toMatch(/Inject an ID\/random source/);
  expect(r.stdout).toMatch(/'fetch' is a host global/);
});

test('화면의 색 literal은 ESLint 오류이고 토큰 파일은 허용된다', () => {
  fixture({
    'src/presentation/theme/tokens.ts': "export const color = { text: '#ffffff' };\n",
    'src/presentation/Title.tsx': "import { Text } from 'react-native';\nexport const Title = () => <Text style={{ color: '#ff0000' }}>x</Text>;\n",
  });
  const bad = lint('src/presentation/Title.tsx');
  expect(bad.status).not.toBe(0);
  expect(bad.stdout).toMatch(/Use a design token/);
  expect(lint('src/presentation/theme/tokens.ts').status).toBe(0);
});

test('편집 훅처럼 eslint.design.mjs 하나로 lint해도 토큰 파일(as const)을 파싱한다', () => {
  fixture({ 'src/presentation/theme/tokens.ts': "export const color = { text: '#ffffff' } as const;\n" });
  const r = spawnSync(process.execPath, [join(repo, 'node_modules/eslint/bin/eslint.js'), '--config', 'eslint.design.mjs', '--no-warn-ignored', 'src/presentation/theme/tokens.ts'], { cwd: dir, encoding: 'utf8' });
  expect(r.stdout).not.toMatch(/Parsing error/);
  expect(r.status).toBe(0);
});
