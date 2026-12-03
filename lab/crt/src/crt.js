import * as THREE from "three";

// Barrel curvature — keep in sync with curveUV() below (used for hit-testing).
export const CURVE = [5.2, 4.2];
export function curveUV(u, v) {
  let x = u * 2 - 1, y = v * 2 - 1;
  const ox = Math.abs(y) / CURVE[0], oy = Math.abs(x) / CURVE[1];
  x += x * ox * ox; y += y * oy * oy;
  return [x * 0.5 + 0.5, y * 0.5 + 0.5];
}

export function crtMaterial(texture) {
  return new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: {
      tTerm: { value: texture },
      uTime: { value: 0 },
      uHaze: { value: 0 },      // CONTRAST knob
      uRoll: { value: 0 },      // V-HOLD knob (accumulated offset)
      uRolling: { value: 0 },
      uNoise: { value: 0 },     // TRACKING knob
      uDegauss: { value: 0 },
      uStatic: { value: 0 },    // channel change burst
      uPower: { value: 0 },     // warm-up
      uFail: { value: 0 },      // red pulse on failing test
      uBulge: { value: 0.09 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uBulge;
      void main() {
        vUv = uv;
        vec3 p = position;
        vec2 q = uv * 2.0 - 1.0;
        p.z += uBulge * (1.0 - 0.5 * dot(q, q));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vUv;
      uniform sampler2D tTerm;
      uniform float uTime, uHaze, uRoll, uRolling, uNoise, uDegauss, uStatic, uPower, uFail;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      vec2 curve(vec2 uv) {
        uv = uv * 2.0 - 1.0;
        vec2 o = abs(uv.yx) / vec2(${CURVE[0].toFixed(2)}, ${CURVE[1].toFixed(2)});
        uv += uv * o * o;
        return uv * 0.5 + 0.5;
      }
      vec3 tap(vec2 uv) {
        if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec3(0.0);
        return texture2D(tTerm, uv).rgb;
      }

      void main() {
        vec2 cuv = curve(vUv);
        vec2 uv = cuv;

        // degauss: magnetic wobble
        uv += uDegauss * 0.018 * vec2(sin(uv.y * 28.0 + uTime * 38.0), cos(uv.x * 22.0 + uTime * 31.0));

        // vertical hold: whole picture rolls
        uv.y = fract(uv.y + uRoll);
        float rollBand = mix(1.0, smoothstep(0.0, 0.035, uv.y) * smoothstep(1.0, 0.965, uv.y), uRolling);

        // VHS tracking: per-line horizontal jitter + travelling noise band
        float line = floor(uv.y * 270.0);
        float bandY = fract(uTime * 0.17);
        float band = smoothstep(0.09, 0.0, abs(uv.y - bandY));
        float jit = hash(vec2(line, floor(uTime * 24.0))) - 0.5;
        uv.x += jit * (0.0012 + uNoise * (0.012 + band * 0.05));
        uv.x += sin(uv.y * 9.0 + uTime * 2.0) * 0.0008;

        // chromatic aberration, stronger toward the edges + with bad tracking
        vec2 dc = (uv - 0.5) * 0.0035 + vec2(0.0012 + uNoise * 0.007, 0.0);
        vec3 col = vec3(tap(uv + dc).r, tap(uv).g, tap(uv - dc).b);

        // phosphor glow (cheap 6-tap blur)
        vec3 g = vec3(0.0);
        g += tap(uv + vec2(0.0025, 0.0)); g += tap(uv - vec2(0.0025, 0.0));
        g += tap(uv + vec2(0.0, 0.0035)); g += tap(uv - vec2(0.0, 0.0035));
        g += tap(uv + vec2(0.006, 0.0)); g += tap(uv - vec2(0.006, 0.0));
        col += g * 0.11;

        // contrast knob: phosphor haze (mirrors HAZE in tests.js)
        col = mix(col, vec3(0.42, 0.5, 0.45), uHaze);

        // noise / snow
        float n = hash(vUv * vec2(1280.0, 960.0) + fract(uTime * 7.31) * 100.0);
        col += (n - 0.5) * (0.05 + uNoise * (0.18 + band * 0.9));
        col = mix(col, vec3(n * 0.9), clamp(uStatic, 0.0, 1.0));

        // scanlines + aperture grille
        col *= 0.74 + 0.26 * sin(cuv.y * 960.0 * 3.14159);
        float m = mod(gl_FragCoord.x, 3.0);
        col *= vec3(m < 1.0 ? 1.0 : 0.78, (m >= 1.0 && m < 2.0) ? 1.0 : 0.78, m >= 2.0 ? 1.0 : 0.78);

        // degauss colour purity shift
        col = mix(col, col.brg * vec3(1.2, 0.9, 1.3), uDegauss * (0.5 + 0.5 * sin(uTime * 18.0)));

        // failure pulse
        col += vec3(0.5, 0.02, 0.08) * uFail * 0.35;

        // vignette + tube edge
        vec2 v = cuv * 2.0 - 1.0;
        float vig = 1.0 - pow(max(abs(v.x), abs(v.y)), 9.0);
        vig *= 1.0 - 0.32 * dot(v, v);
        col *= vig * rollBand;
        if (cuv.x < 0.0 || cuv.x > 1.0 || cuv.y < 0.0 || cuv.y > 1.0) col = vec3(0.006, 0.008, 0.007);

        // flicker + warm-up (power-on collapses from a horizontal line)
        col *= 0.96 + 0.04 * sin(uTime * 113.0);
        float warm = smoothstep(0.0, 1.0, uPower);
        float lineOpen = smoothstep(0.0, 0.5, uPower);
        col *= step(abs(vUv.y - 0.5), 0.5 * lineOpen + 0.004) * warm + step(abs(vUv.y - 0.5), 0.004) * (1.0 - warm) * 3.0;

        gl_FragColor = vec4(max(col, 0.0) * 1.15, 1.0);
      }`,
  });
}
