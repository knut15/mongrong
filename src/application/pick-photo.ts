import type { ErrorReporter, PhotoPicker, PickResult } from './ports';

// 사진 고르기(REQ-001). 권한 거부·취소는 사용자 선택이라 보고하지 않고, 예상하지 못한 실패만 보고한다(REQ-009).

export type PickOutcome = PickResult | { kind: 'failed' };

export async function pickPhoto(deps: { picker: PhotoPicker; reporter: ErrorReporter }): Promise<PickOutcome> {
  try {
    return await deps.picker.pick();
  } catch (error) {
    deps.reporter.report(error, { feature: 'pick-photo' });
    return { kind: 'failed' };
  }
}

/** 카메라로 찍기(camera-capture REQ-001·002). 거부·취소·카메라 없음은 보고하지 않고, 예상하지 못한 실패만 보고한다 */
export async function capturePhoto(deps: { picker: PhotoPicker; reporter: ErrorReporter }): Promise<PickOutcome> {
  try {
    return await deps.picker.capture();
  } catch (error) {
    deps.reporter.report(error, { feature: 'capture-photo' });
    return { kind: 'failed' };
  }
}
