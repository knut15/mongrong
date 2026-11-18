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
} from '../../src/application';

export const photo: Photo = {
  id: 'asset-1',
  uri: 'file:///var/mobile/Media/DCIM/IMG_0001.HEIC',
  size: { width: 6000, height: 4000 },
  exifDate: '2024:03:05 10:00:00',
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
