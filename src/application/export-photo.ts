import { exportSize, formatDateStamp, grainSeed, stampDate, type EditSettings } from '../domain';
import type { Clock, ErrorReporter, Photo, PhotoLibrary, PhotoRenderer, Sharer } from './ports';

// 저장(REQ-007)과 공유(REQ-008). 둘 다 현재 설정으로 새 JPEG를 만들어 내보내며 원본은 건드리지 않는다.
// 진행 중에 다시 부르면 새 작업을 시작하지 않고 진행 중인 작업의 결과를 돌려준다(중복 저장 방지).

export type ExportOutcome = 'saved' | 'shared' | 'cancelled' | 'denied' | 'failed';

export type ExportDeps = {
  renderer: PhotoRenderer;
  library: PhotoLibrary;
  sharer: Sharer;
  reporter: ErrorReporter;
  clock: Clock;
};

export type PhotoExporter = {
  save(photo: Photo, settings: EditSettings): Promise<ExportOutcome>;
  share(photo: Photo, settings: EditSettings): Promise<ExportOutcome>;
  isBusy(): boolean;
};

export function createPhotoExporter(deps: ExportDeps): PhotoExporter {
  let running: Promise<ExportOutcome> | null = null;

  const render = (photo: Photo, settings: EditSettings) =>
    deps.renderer.render({
      photo,
      settings,
      size: exportSize(photo.size),
      stamp: settings.effects.dateStamp ? formatDateStamp(stampDate((photo.exifDate as string).slice(0, 19), deps.clock.today())) : null,
      grainSeed: grainSeed(photo.id),
    });

  const run = (feature: string, job: () => Promise<ExportOutcome>): Promise<ExportOutcome> => {
    if (running) return running;
    running = job()
      .catch((error: unknown): ExportOutcome => {
        deps.reporter.report(error, { feature });
        return 'failed';
      })
      .finally(() => {
        running = null;
      });
    return running;
  };

  return {
    save: (photo, settings) =>
      run('save-photo', async () => {
        const { uri } = await render(photo, settings);
        return deps.library.save(uri);
      }),
    share: (photo, settings) =>
      run('share-photo', async () => {
        const { uri } = await render(photo, settings);
        return deps.sharer.share(uri);
      }),
    isBusy: () => running !== null,
  };
}
