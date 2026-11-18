import type { PickOutcome } from '../../application';
import { Notice } from '../components';

/** 사진을 가져온 곳: 보관함에서 고르기 또는 카메라로 찍기(camera-capture) */
export type PhotoSource = 'library' | 'camera';

export type SourceProblem = { kind: 'denied' | 'failed' | 'unavailable'; source: PhotoSource } | null;

/** 고르기·찍기 결과 중 안내가 필요한 것만 남긴다(찍음·취소는 안내 없음) */
export function problemOf(outcome: PickOutcome, source: PhotoSource): SourceProblem {
  return outcome.kind === 'denied' || outcome.kind === 'failed' || outcome.kind === 'unavailable' ? { kind: outcome.kind, source } : null;
}

/** 첫 화면과 편집 화면이 함께 쓰는 권한·실패·카메라 없음 안내 */
export function SourceProblemNotice({
  problem,
  onOpenSettings,
  onRetry,
}: {
  problem: SourceProblem;
  onOpenSettings: () => void;
  onRetry: (source: PhotoSource) => void;
}) {
  if (!problem) return null;
  const camera = problem.source === 'camera';
  switch (problem.kind) {
    case 'denied':
      return (
        <Notice
          tone="permission"
          message={camera ? '사진을 찍으려면 카메라 접근을 허용해 주세요.' : '사진을 고르려면 사진 보관함 접근을 허용해 주세요.'}
          actionLabel="설정 열기"
          onAction={onOpenSettings}
        />
      );
    case 'unavailable':
      return <Notice tone="info" message="이 기기에서는 카메라를 쓸 수 없어요. 사진 보관함에서 골라 주세요." />;
    case 'failed':
      return (
        <Notice
          tone="error"
          message={camera ? '사진을 찍지 못했어요. 다시 시도해 주세요.' : '사진을 불러오지 못했어요. 다시 시도해 주세요.'}
          actionLabel="다시 시도"
          onAction={() => onRetry(problem.source)}
        />
      );
  }
}
