// 필름 셰이더(REQ-002~005). 미리보기(Skia Canvas)와 저장(오프스크린)이 같은 SkSL을 쓴다.
// 모든 보정은 값이 0(IDENTITY_PARAMS)이면 입력을 그대로 돌려주도록 짰다(AC-006).
// 렌즈 필터(ND·CPL·UV)는 필름 보정 앞에서, 흐림(토이 가장자리·접사)은 흐린 이미지(blurred)를 거리 마스크로 섞어서 만든다(toy-macro-lens-wide).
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
  ['ndStops', 1],
  ['cpl', 1],
  ['uvFilter', 1],
  ['edgeBlur', 1],
  ['focus', 2],
  ['focusBlur', 1],
] as const;

/** 접사: 초점에서 이 거리(사진 긴 변 대비)까지는 선명하고, 바깥 거리부터는 완전히 흐리다 */
export const FOCUS_SHARP = 0.1;
export const FOCUS_FAR = 0.42;

export const filmShaderSource = `
uniform shader image;
uniform shader blurred;
${FILM_UNIFORMS.map(([name, n]) => `uniform ${n === 1 ? 'float' : `float${n}`} ${name};`).join('\n')}

float hash(float2 q) {
  return fract(sin(dot(q, float2(12.9898, 78.233)) + grainSeed * 437.585) * 43758.5453);
}

half4 main(float2 p) {
  half4 src = image.eval(p);
  float3 c = float3(src.rgb);
  float2 uv = (p - origin) / size;
  float3 lumaW = float3(0.2126, 0.7152, 0.0722);

  // 흐림: 가장자리(토이 필름)와 초점에서 먼 곳(접사) 중 큰 쪽만큼 흐린 이미지를 섞는다
  float edge = edgeBlur * smoothstep(0.35, 1.0, length(uv - 0.5) * 1.4142);
  float far = focusBlur * smoothstep(${FOCUS_SHARP}, ${FOCUS_FAR}, length((uv - focus) * size / max(size.x, size.y)));
  float soft = max(edge, far);
  if (soft > 0.0) c = mix(c, float3(blurred.eval(p).rgb), soft);

  // 렌즈 필터. 값이 모두 0이면 그대로다
  c *= exp2(-ndStops);
  float sky = clamp((c.b - max(c.r, c.g)) * 3.0, 0.0, 1.0);
  c = mix(c, c * float3(0.62, 0.8, 0.98), cpl * sky);
  float cl = dot(c, lumaW);
  c = mix(float3(cl), c, 1.0 + 0.3 * cpl);
  float spread = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
  c *= 1.0 - 0.3 * cpl * smoothstep(0.7, 1.0, cl) * (1.0 - clamp(spread * 4.0, 0.0, 1.0));
  c = mix(c, (c - 0.04) / 0.96, uvFilter);
  c *= float3(1.0 + 0.01 * uvFilter, 1.0, 1.0 - 0.04 * uvFilter);

  c *= exp2(exposure);
  c += float3(temperature * 0.08, -tint * 0.08, -temperature * 0.08);
  c = (c - 0.5) * (1.0 + contrast) + 0.5;
  float l = dot(c, lumaW);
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
