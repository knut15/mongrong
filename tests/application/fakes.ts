import type {
  Clock,
  ErrorContext,
  ErrorReporter,
  Photo,
  PhotoLibrary,
  PhotoPicker,
  PhotoRenderer,
  PickResult,
  RenderRequest,
  Sharer,
  ReportingPreferenceStore,
  ThemeStore,
} from '../../src/application';

export const photo: Photo = {
  id: 'asset-1',
  uri: 'file:///var/mobile/Media/DCIM/IMG_0001.HEIC',
  size: { width: 6000, height: 4000 },
  exifDate: '2024:03:05 10:00:00',
  location: null,
  camera: null,
};

export class FakeReporter implements ErrorReporter {
  readonly reports: { error: unknown; context: ErrorContext }[] = [];
  report(error: unknown, context: ErrorContext) {
    this.reports.push({ error, context });
  }
}

export class FakePicker implements PhotoPicker {
  constructor(
    private readonly next: () => Promise<PickResult>,
    private readonly nextCapture: () => Promise<PickResult> = next,
  ) {}
  pick() {
    return this.next();
  }
  capture() {
    return this.nextCapture();
  }
}

export class FakeRenderer implements PhotoRenderer {
  readonly requests: RenderRequest[] = [];
  fail: Error | null = null;
  release: (() => void) | null = null;
  hold = false;
  async render(request: RenderRequest) {
    this.requests.push(request);
    if (this.hold) await new Promise<void>((r) => (this.release = r));
    if (this.fail) throw this.fail;
    return { uri: `file:///cache/out-${this.requests.length}.jpg` };
  }
}

export class FakeLibrary implements PhotoLibrary {
  readonly saved: string[] = [];
  answer: 'saved' | 'denied' = 'saved';
  async save(uri: string) {
    this.saved.push(uri);
    return this.answer;
  }
}

export class FakeSharer implements Sharer {
  readonly shared: string[] = [];
  answer: 'shared' | 'cancelled' = 'shared';
  async share(uri: string) {
    this.shared.push(uri);
    return this.answer;
  }
}

export const fixedClock: Clock = { today: () => ({ year: 2026, month: 11, day: 18 }) };

export class FakeThemeStore implements ThemeStore {
  saved: string[] = [];
  constructor(
    private value: string | null = null,
    private readonly failure: { load?: Error; save?: Error } = {},
  ) {}
  async load() {
    if (this.failure.load) throw this.failure.load;
    return this.value;
  }
  async save(themeId: string) {
    if (this.failure.save) throw this.failure.save;
    this.saved.push(themeId);
    this.value = themeId;
  }
}

export class FakeReportingStore implements ReportingPreferenceStore {
  saved: boolean[] = [];
  constructor(
    private value: boolean | null = null,
    private readonly failure: { load?: Error; save?: Error } = {},
  ) {}
  async load() {
    if (this.failure.load) throw this.failure.load;
    return this.value;
  }
  async save(enabled: boolean) {
    if (this.failure.save) throw this.failure.save;
    this.saved.push(enabled);
    this.value = enabled;
  }
}
