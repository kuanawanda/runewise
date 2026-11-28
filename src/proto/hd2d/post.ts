/**
 * Post: MSAA scene render, a two-pass tilt-shift (sharp band around the hero,
 * blur toward the top and bottom of the screen, the "miniature diorama" look),
 * a soft vignette and sRGB output, in three passes.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const vert = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const BLUR = /* glsl */`
    uniform sampler2D tDiffuse; uniform vec2 dir; uniform float focus, band, ramp, amount; varying vec2 vUv;
    vec4 tilt() {
      float k = smoothstep(band, band + ramp, abs(vUv.y - focus)) * amount;
      vec2 o1 = dir * 1.3846153846 * k, o2 = dir * 3.2307692308 * k;
      vec4 s = texture2D(tDiffuse, vUv) * 0.2270270270;
      s += (texture2D(tDiffuse, vUv + o1) + texture2D(tDiffuse, vUv - o1)) * 0.3162162162;
      s += (texture2D(tDiffuse, vUv + o2) + texture2D(tDiffuse, vUv - o2)) * 0.0702702703;
      return s;
    }`;
const blurUniforms = () => ({ tDiffuse: { value: null }, dir: { value: new THREE.Vector2() }, focus: { value: 0.46 }, band: { value: 0.16 }, ramp: { value: 0.34 }, amount: { value: 2.2 } });

/** First half of the tilt-shift: horizontal blur. */
const TiltH = { name: 'TiltH', uniforms: blurUniforms(), vertexShader: vert, fragmentShader: BLUR + 'void main() { gl_FragColor = tilt(); }' };

/** Second half, folded together with the grade (saturation, vignette, warmth) and sRGB output, to keep the chain at three passes. */
const TiltVGrade = {
  name: 'TiltVGrade',
  uniforms: { ...blurUniforms(), vig: { value: 0.32 }, warm: { value: new THREE.Vector3(1.03, 1.0, 0.95) } },
  vertexShader: vert,
  fragmentShader: BLUR + /* glsl */`
    uniform float vig; uniform vec3 warm;
    void main() {
      vec4 c = tilt();
      float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb = mix(vec3(l), c.rgb, 1.1);
      vec2 p = (vUv - 0.5) * vec2(1.0, 1.15);
      c.rgb *= mix(1.0 - vig, 1.0, smoothstep(0.78, 0.28, length(p))) * warm;
      gl_FragColor = linearToOutputTexel(vec4(max(c.rgb, 0.0), 1.0));
    }`,
};

export interface Post {
  composer: EffectComposer;
  setSize(w: number, h: number, pr: number): void;
  setFocus(f: number, strength: number): void;
}

export function makePost(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): Post {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  // MSAA on the scene pass; on high-DPI screens the extra pixels already hide stair-steps, so skip it there
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: renderer.getPixelRatio() > 1.25 ? 0 : 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const h = new ShaderPass(TiltH), v = new ShaderPass(TiltVGrade);
  composer.addPass(h); composer.addPass(v);
  const post: Post = {
    composer,
    setSize(w, hh, pr) {
      composer.setPixelRatio(pr); composer.setSize(w, hh);
      (h.uniforms.dir!.value as THREE.Vector2).set(1 / w, 0);
      (v.uniforms.dir!.value as THREE.Vector2).set(0, 1 / hh);
    },
    setFocus(f, strength) { for (const p of [h, v]) { p.uniforms.focus!.value = f; p.uniforms.amount!.value = strength; } },
  };
  return post;
}
