// 디자인 검사의 단일 원본(design-quality 스킬 템플릿). 기준 문서는 docs/design-contract.md다.
module.exports = {
  platform: 'react-native',

  tokens: {
    // 색·글자·간격·반경의 원본. 이 파일만 literal 값을 가진다.
    sources: ['src/presentation/theme/**'],
    protectedProperties: [
      'color', 'backgroundColor', 'borderColor', 'fontSize', 'fontFamily', 'fontWeight', 'lineHeight', 'letterSpacing',
      'margin*', 'padding*', 'gap', 'rowGap', 'columnGap', 'borderRadius', 'borderWidth', 'shadowColor', 'zIndex',
    ],
    allowedLiterals: [0, 'auto', 'transparent', '100%'],
    forbidArbitraryUtilities: false,
  },

  components: {
    library: ['src/presentation/components/**'],
    // 화면은 공통 컴포넌트를 쓴다. 눌리는 요소·슬라이더를 직접 만들지 않는다.
    restrictedImports: [
      { name: 'react-native', importNames: ['Button', 'TouchableOpacity', 'TouchableHighlight', 'Pressable', 'Switch'], message: 'src/presentation/components의 Button·Toggle·PresetChip을 쓴다(docs/design-contract.md)' },
      { name: '@react-native-community/slider', message: 'IntensitySlider를 쓴다(docs/design-contract.md)' },
    ],
  },

  reactNative: {
    minTouchTarget: 44,
    cases: [
      { id: 'button', states: ['primary', 'ghost', 'disabled', 'loading'] },
      { id: 'toggle', states: ['on', 'off'] },
      { id: 'intensity-slider', states: ['min', 'mid', 'max', 'accessory'] },
      { id: 'preset-chip', states: ['selected', 'unselected', 'recipe', 'new'] },
      { id: 'notice', states: ['info', 'error', 'permission'] },
      { id: 'tab-bar', states: ['first', 'last', 'small'] },
      { id: 'tool-button', states: ['idle', 'selected', 'changed', 'switch-on', 'switch-off'] },
      { id: 'hold-to-compare', states: ['filtered', 'original'] },
      { id: 'icon-button', states: ['enabled', 'disabled'] },
      { id: 'theme-option', states: ['selected', 'unselected'] },
      { id: 'toast', states: ['shown'] },
      { id: 'page-dots', states: ['first', 'last'] },
      { id: 'dot-map', states: ['located', 'no-location'] },
      { id: 'choice-group', states: ['first', 'last'] },
      { id: 'focus-pad', states: ['active', 'resting'] },
      { id: 'step-gauge', states: ['min', 'mid', 'max'] },
      { id: 'share-button', states: ['enabled', 'loading', 'disabled'] },
      { id: 'color-swatch', states: ['selected', 'unselected'] },
    ],
  },
};
