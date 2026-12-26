import * as THREE from 'three';
import { PALETTE } from './palette.js';
import { groundAt } from './layout.js';
import { clamp } from './kit.js';

export function createOcean() {
  const size = 240;
  const segs = 120;
  const geom = new THREE.PlaneGeometry(size, size, segs, segs);
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position;
  const depths = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const g = Math.hypot(x, z) < 34 ? groundAt(x, z) : -3.4;
    depths[i] = clamp(-g, 0, 4.0);
  }
  geom.setAttribute('aDepth', new THREE.BufferAttribute(depths, 1));

  const uniforms = {
    uTime: { value: 0 },
    uShallow: { value: new THREE.Color(PALETTE.seaShallow) },
    uMid: { value: new THREE.Color(PALETTE.seaMid) },
    uDeep: { value: new THREE.Color(PALETTE.seaDeep) },
    uLightTint: { value: new THREE.Color('#ffffff') },
    fogColor: { value: new THREE.Color('#dcebd9') },
    fogNear: { value: 60 },
    fogFar: { value: 140 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    fog: true,
    vertexShader: /* glsl */ `
      attribute float aDepth;
      uniform float uTime;
      varying float vDepth;
      varying vec2 vWorldXZ;
      varying float vFogDepth;

      void main() {
        vDepth = aDepth;
        vec3 p = position;
        float wave = sin(p.x * 0.28 + uTime * 1.1) * 0.045 + cos(p.z * 0.24 + uTime * 0.85) * 0.045;
        p.y += wave * smoothstep(0.05, 0.9, aDepth);
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        vWorldXZ = p.xz;
        vFogDepth = -mvPosition.z;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uShallow;
      uniform vec3 uMid;
      uniform vec3 uDeep;
      uniform vec3 uLightTint;
      uniform vec3 fogColor;
      uniform float fogNear;
      uniform float fogFar;

      varying float vDepth;
      varying vec2 vWorldXZ;
      varying float vFogDepth;

      void main() {
        float ripple = sin(vWorldXZ.x * 0.65 + uTime * 1.2) * cos(vWorldXZ.y * 0.55 - uTime * 0.9);
        float d = vDepth + ripple * 0.06;

        vec3 col = mix(uShallow, uMid, smoothstep(0.18, 1.45, d));
        col = mix(col, uDeep, smoothstep(1.35, 3.2, d));

        // Subtle shoreline shimmer
        float foam = smoothstep(0.28, 0.05, vDepth + sin(uTime * 1.8 + vWorldXZ.x * 0.4) * 0.04);
        col = mix(col, vec3(0.96, 0.98, 0.99), foam * 0.35);

        col *= uLightTint;

        float alpha = mix(0.76, 0.96, smoothstep(0.05, 1.6, vDepth));
        gl_FragColor = vec4(col, alpha);

        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  });

  const mesh = new THREE.Mesh(geom, material);
  mesh.position.y = 0.0;
  mesh.renderOrder = 1;

  return {
    mesh,
    uniforms,
    update(t) {
      uniforms.uTime.value = t;
    },
  };
}
