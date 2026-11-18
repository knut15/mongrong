import { useRouter } from 'expo-router';

import { ThemeScreen, useThemeChoice } from '../presentation';

export default function Theme() {
  const router = useRouter();
  const { theme, choose } = useThemeChoice();
  return <ThemeScreen themeId={theme.id} onSelect={choose} onClose={() => router.back()} />;
}
