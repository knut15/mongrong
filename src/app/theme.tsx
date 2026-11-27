import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import { container } from '../bootstrap/container';
import { ThemeScreen, useThemeChoice } from '../presentation';

export default function Theme() {
  const router = useRouter();
  const { theme, choose } = useThemeChoice();
  // 기본은 켜짐(대부분의 저장값). 저장값을 읽으면 바꾼다
  const [reporting, setReporting] = useState(true);
  useEffect(() => {
    void container.reporting.load().then(setReporting);
  }, []);
  const changeReporting = (next: boolean) => {
    setReporting(next);
    void container.reporting.set(next);
  };
  return (
    <ThemeScreen
      themeId={theme.id}
      onSelect={choose}
      onClose={() => router.back()}
      reportingEnabled={reporting}
      onReportingChange={changeReporting}
    />
  );
}
