// 마지막으로 요청한 키 하나만 기억하는 비동기 캐시. 미리보기와 프리셋 썸네일 7개가 같은 사진 디코드를 나눠 쓰고,
// 다른 사진을 고르면 이전 사진의 디코드를 놓아 메모리가 쌓이지 않게 한다(리뷰 R-3).

export function latestCache<T>(load: (key: string) => Promise<T>) {
  let key: string | null = null;
  let value: Promise<T> | null = null;
  return {
    get(k: string): Promise<T> {
      if (k !== key || !value) {
        const next = load(k);
        key = k;
        value = next;
        next.catch(() => {
          if (value === next) {
            key = null;
            value = null;
          }
        });
      }
      return value;
    },
  };
}
