import { FileThemeStore } from '../../src/infrastructure/device/theme-store';

// expo-file-system의 File을 메모리 파일로 바꾼다
const mockFiles = new Map<string, string>();
let mockDocumentReads = 0;
jest.mock('expo-file-system', () => ({
  Paths: {
    get document() {
      mockDocumentReads += 1;
      return 'file:///documents';
    },
  },
  File: class {
    uri: string;
    constructor(dir: string, name: string) {
      this.uri = `${dir}/${name}`;
    }
    get exists() {
      return mockFiles.has(this.uri);
    }
    async text() {
      return mockFiles.get(this.uri) ?? '';
    }
    async write(content: string) {
      mockFiles.set(this.uri, content);
    }
  },
}));

beforeEach(() => mockFiles.clear());

// 테마 선택 파일(themes REQ-003)
test('파일이 없으면 null, 저장하면 문서 폴더 theme.json에 남고 다시 읽힌다(AC-005, AC-006)', async () => {
  const store = new FileThemeStore();
  expect(await store.load()).toBeNull();
  await store.save('sage');
  expect(mockFiles.get('file:///documents/theme.json')).toBe('{"theme":"sage"}');
  expect(await new FileThemeStore().load()).toBe('sage');
});

test('모양이 다른 내용은 null, 깨진 JSON은 예외(유스케이스가 보고)', async () => {
  mockFiles.set('file:///documents/theme.json', '{"theme":3}');
  expect(await new FileThemeStore().load()).toBeNull();
  mockFiles.set('file:///documents/theme.json', '{oops');
  await expect(new FileThemeStore().load()).rejects.toThrow();
});

test('만들 때는 문서 폴더를 건드리지 않는다(Release 빌드의 경로 정보 생성이 Node·웹에서 앱 코드를 불러온다)', () => {
  mockDocumentReads = 0;
  new FileThemeStore();
  expect(mockDocumentReads).toBe(0);
});
