// 필름 셰이더(REQ-002~005). 미리보기(Skia Canvas)와 저장(오프스크린)이 같은 SkSL을 쓴다.
// 모든 보정은 값이 0(IDENTITY_PARAMS)이면 입력을 그대로 돌려주도록 짰다(AC-006).
// 그레인 칸 크기는 사진 긴 변 기준(필터별 grainCells)이라 미리보기와 저장 결과의 무늬가 같은 자리에 생긴다(REQ-004, preset-grain).

export const FILM_UNIFORMS = [
  ['origin', 2],
  ['size', 2],
  ['exposure', 1],
  ['contrast', 1],
  ['saturation', 1],
  ['temperature', 1],
  ['tint', 1],
  ['fade', 1],
  ['shadowTint', 3],
  ['shadowStrength', 1],
  ['highlightTint', 3],
  ['highlightStrength', 1],
  ['vignette', 1],
  ['grainAmount', 1],
  ['grainSeed', 1],
  ['grainCells', 1],
  ['leakAmount', 1],
] as const;

export const filmShaderSource = `
uniform shader image;
${FILM_UNIFORMS.map(([name, n]) => `uniform ${n === 1 ? 'float' : `float${n}`} ${name};`).join('\n')}

float hash(float2 q) {
  return fract(sin(dot(q, float2(12.9898, 78.233)) + grainSeed * 437.585) * 43758.5453);
}

half4 main(float2 p) {
  half4 src = image.eval(p);
  float3 c = float3(src.rgb);
  float2 uv = (p - origin) / size;

  c *= exp2(exposure);
  c += float3(temperature * 0.08, -tint * 0.08, -temperature * 0.08);
  c = (c - 0.5) * (1.0 + contrast) + 0.5;
  float l = dot(c, float3(0.2126, 0.7152, 0.0722));
  c = mix(float3(l), c, 1.0 + saturation);
  float lum = clamp(l, 0.0, 1.0);
  c = mix(c, shadowTint, shadowStrength * (1.0 - lum) * 0.5);
  c *= mix(float3(1.0), highlightTint, highlightStrength * lum);
  c = fade + c * (1.0 - fade);
  c *= 1.0 - vignette * smoothstep(0.35, 1.0, length(uv - 0.5) * 1.4142);

  float leak = smoothstep(0.75, 0.0, distance(uv, float2(1.02, 0.12)));
  c += leakAmount * leak * float3(1.0, 0.38, 0.12);

  float2 cell = floor(uv * size / max(size.x, size.y) * grainCells);
  c += grainAmount * (hash(cell) - 0.5) * 0.14;

  return half4(half3(clamp(c, 0.0, 1.0)), src.a);
}
`;
