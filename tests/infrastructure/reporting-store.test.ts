import { FileReportingStore } from '../../src/infrastructure/device/reporting-store';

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

// 오류 보고 선택 파일(crash-report-toggle REQ-001)
test('파일이 없으면 null, 끔으로 저장하면 reporting.json에 남고 다시 읽힌다(AC-002)', async () => {
  const store = new FileReportingStore();
  expect(await store.load()).toBeNull();
  await store.save(false);
  expect(mockFiles.get('file:///documents/reporting.json')).toBe('{"enabled":false}');
  expect(await new FileReportingStore().load()).toBe(false);
});

test('모양이 다른 내용은 null, 깨진 JSON은 예외(유스케이스가 보고)', async () => {
  mockFiles.set('file:///documents/reporting.json', '{"enabled":"no"}');
  expect(await new FileReportingStore().load()).toBeNull();
  mockFiles.set('file:///documents/reporting.json', '{oops');
  await expect(new FileReportingStore().load()).rejects.toThrow();
});

test('만들 때는 문서 폴더를 건드리지 않는다', () => {
  mockDocumentReads = 0;
  new FileReportingStore();
  expect(mockDocumentReads).toBe(0);
});
