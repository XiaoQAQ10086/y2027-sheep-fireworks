import * as THREE from 'three';

/**
 * 1) Additive glow particle shader for sparks, rocket trails, and classic fireworks.
 * Renders hot cores + soft halos in a single draw call with zero post-processing cost.
 */
export const ADDITIVE_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aColor;

  varying vec3 vColor;
  varying float vAlpha;

  uniform float uPixelRatio;
  uniform float uSizeScale;

  void main() {
    vColor = aColor;
    vAlpha = aAlpha;

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float dist = max(1.0, -mvPosition.z);
    gl_PointSize = clamp(aSize * uSizeScale * uPixelRatio * (185.0 / dist), 1.8, 38.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const ADDITIVE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  uniform float uHdrBoost;

  void main() {
    if (vAlpha <= 0.008) discard;

    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv) * 2.0;
    if (d > 1.0) discard;

    // Blinding incandescent HDR core + silky exponential optical halo + 4-point star diffraction rays!
    float core = smoothstep(0.38, 0.0, d);
    float halo = pow(max(0.0, 1.0 - d), 2.15);
    float crossRay = (exp(-abs(uv.x) * 26.0) * exp(-abs(uv.y) * 5.0)
                    + exp(-abs(uv.y) * 26.0) * exp(-abs(uv.x) * 5.0)) * 0.48;

    vec3 hotCore = mix(vColor, vec3(1.0, 0.99, 0.95), clamp(core * 0.72 + crossRay * 0.35, 0.0, 1.0));
    float intensity = halo * 0.85 + core * 0.78 + crossRay * 0.52;
    vec3 hdrColor = hotCore * uHdrBoost;

    gl_FragColor = vec4(hdrColor, clamp(intensity * vAlpha, 0.0, 1.0));
  }
`;

/**
 * 2) True-color crisp luminous dot shader for 3D Sheep Portraits, Holograms & Countdown Digits.
 * Uses NormalBlending + tight dot diameter so dense overlapping particles NEVER blow out to white!
 * Preserves dark pupils, rosy cheeks, tan skin, pink bows, green sprout, gold bells & red scars!
 */
export const PORTRAIT_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aColor;

  varying vec3 vColor;
  varying float vAlpha;

  uniform float uPixelRatio;
  uniform float uSizeScale;

  void main() {
    vColor = aColor;
    vAlpha = aAlpha;

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float dist = max(1.0, -mvPosition.z);
    // Razor-sharp fine pinpoint pyrotechnic ember beads (1.7..6.4px) -> zero muddy blob blur!
    gl_PointSize = clamp(aSize * uSizeScale * uPixelRatio * (56.0 / dist), 1.7, 6.4);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const PORTRAIT_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.02) discard;

    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv) * 2.0;
    if (d > 1.0) discard;

    // Fine glowing pyrotechnic bead: keeps dark eyes/glasses crisp while illuminating bright colors!
    float luma = dot(vColor, vec3(0.299, 0.587, 0.114));
    float core = smoothstep(0.45, 0.0, d);
    float body = smoothstep(1.0, 0.28, d);
    vec3 vivid = clamp(vColor * 1.08, 0.0, 1.0);
    vec3 col = mix(vivid, min(vec3(1.0), vivid + vec3(0.22 * luma)), core * 0.55);

    gl_FragColor = vec4(col, body * vAlpha);
  }
`;

export function createGlowParticleMaterial(sizeScale = 1.0, hdrBoost = 1.65): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: ADDITIVE_VERTEX_SHADER,
    fragmentShader: ADDITIVE_FRAGMENT_SHADER,
    uniforms: {
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2.0) },
      uSizeScale: { value: sizeScale },
      uHdrBoost: { value: hdrBoost },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

export function createPortraitParticleMaterial(
  sizeScale = 1.0,
  depthWrite = false
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: PORTRAIT_VERTEX_SHADER,
    fragmentShader: PORTRAIT_FRAGMENT_SHADER,
    uniforms: {
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2.0) },
      uSizeScale: { value: sizeScale },
    },
    transparent: true,
    depthTest: true,
    depthWrite,
    blending: THREE.NormalBlending,
  });
}
