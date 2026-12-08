// Hero "heat haze": the marble image rendered through a shader that ripples
// like air above a flame around the pointer, with a soft warm glow.
import { WebGLRenderer, Scene, OrthographicCamera, PlaneGeometry, ShaderMaterial, Mesh, TextureLoader, Vector2, SRGBColorSpace, LinearFilter } from 'three';

const vert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position, 1.0); }
`;

const frag = /* glsl */ `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uRes;
uniform vec2 uImg;
uniform vec2 uMouse;     // 0..1, smoothed
uniform float uTime;
uniform float uHover;    // 0..1 pointer presence
uniform float uScroll;   // 0..1 hero scrolled
varying vec2 vUv;

// simplex-ish value noise
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }

void main() {
  // cover-fit
  float rs = uRes.x / uRes.y, ri = uImg.x / uImg.y;
  vec2 scale = rs > ri ? vec2(1.0, ri / rs) : vec2(rs / ri, 1.0);
  vec2 uv = (vUv - 0.5) * scale * (1.0 - 0.06 * sin(uTime * 0.15) - 0.08 * uScroll) + 0.5;

  vec2 aspect = vec2(rs, 1.0);
  float d = distance(vUv * aspect, uMouse * aspect);
  float field = smoothstep(0.45, 0.0, d) * uHover;

  // rising heat shimmer
  vec2 q = vec2(uv.x * 6.0, uv.y * 6.0 - uTime * 0.9);
  float n = fbm(q);
  vec2 disp = vec2(n - 0.5, fbm(q + 3.7) - 0.5);
  float ambient = 0.004 + 0.01 * uScroll;
  uv += disp * (ambient + 0.045 * field);

  // chromatic split near the pointer
  float ca = 0.006 * field;
  vec3 col;
  col.r = texture2D(uTex, uv + vec2(ca, 0.0)).r;
  col.g = texture2D(uTex, uv).g;
  col.b = texture2D(uTex, uv - vec2(ca, 0.0)).b;

  // warm glow
  vec3 warm = vec3(1.0, 0.45, 0.3);
  col = mix(col, col * warm * 1.35, field * 0.35);
  col += warm * 0.08 * field * n;

  // vignette
  float v = smoothstep(1.1, 0.35, length(vUv - 0.5));
  col *= mix(0.88, 1.0, v);
  gl_FragColor = vec4(col, 1.0);
}
`;

export function initHero(hero) {
  const canvas = hero.querySelector('.hero__gl');
  const img = hero.querySelector('.hero__img');
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  } catch { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    uTex: { value: null }, uRes: { value: new Vector2(1, 1) }, uImg: { value: new Vector2(1232, 928) },
    uMouse: { value: new Vector2(0.5, 0.5) }, uTime: { value: 0 }, uHover: { value: 0 }, uScroll: { value: 0 },
  };
  const mat = new ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms });
  scene.add(new Mesh(new PlaneGeometry(2, 2), mat));

  new TextureLoader().load(img.currentSrc || img.src, (tex) => {
    tex.colorSpace = SRGBColorSpace;
    tex.minFilter = LinearFilter;
    uniforms.uTex.value = tex;
    uniforms.uImg.value.set(tex.image.width, tex.image.height);
    resize();
    renderer.render(scene, camera);
    hero.classList.add('gl-ready');
  });

  function resize() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    uniforms.uRes.value.set(w, h);
  }
  addEventListener('resize', resize);

  const target = new Vector2(0.5, 0.5);
  let hoverTarget = 0;
  // On touch devices, let the heat wander on its own
  const touch = matchMedia('(hover: none)').matches;
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    target.set((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height);
    hoverTarget = 1;
  });
  hero.addEventListener('pointerleave', () => (hoverTarget = 0));

  let visible = true;
  new IntersectionObserver(([en]) => (visible = en.isIntersecting)).observe(hero);

  const start = performance.now();
  (function loop() {
    requestAnimationFrame(loop);
    if (!visible || !uniforms.uTex.value) return;
    const t = (performance.now() - start) / 1000;
    if (touch) { target.set(0.5 + Math.sin(t * 0.4) * 0.25, 0.45 + Math.cos(t * 0.3) * 0.15); hoverTarget = 0.7; }
    uniforms.uTime.value = t;
    uniforms.uMouse.value.lerp(target, 0.06);
    uniforms.uHover.value += (hoverTarget - uniforms.uHover.value) * 0.05;
    uniforms.uScroll.value = Math.min(1, scrollY / hero.clientHeight);
    renderer.render(scene, camera);
  })();
}
