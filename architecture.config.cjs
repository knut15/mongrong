// 계층 경로와 허용 의존성의 단일 원본(clean-architecture 스킬 템플릿, docs/architecture.md 참고).
// .dependency-cruiser.cjs·eslint.architecture.mjs가 읽고 scripts/check-architecture.mjs가 검증한다.
// adapters 계층은 두지 않는다. 외부 DTO 변환이 infrastructure 안에서 끝난다(docs/plans/mongrong-v1.md 1절).
// src/app(expo-router 경로 파일)은 화면을 조립하는 진입점이라 bootstrap이다.
const all = ['domain', 'application', 'infrastructure', 'presentation'];

module.exports = {
  sourceRoots: ['src'],
  tsConfig: 'tsconfig.json',
  coreLayers: ['domain', 'application'],
  layers: {
    domain: { paths: ['src/domain'], dependsOn: [], packages: [], node: false },
    application: { paths: ['src/application'], dependsOn: ['domain'], packages: [], node: false },
    infrastructure: { paths: ['src/infrastructure'], dependsOn: ['domain', 'application'], packages: '*', node: true },
    presentation: { paths: ['src/presentation'], dependsOn: ['domain', 'application'], packages: '*', node: false },
    bootstrap: { paths: ['src/bootstrap', 'src/app'], dependsOn: all, packages: '*', node: true },
  },
};
