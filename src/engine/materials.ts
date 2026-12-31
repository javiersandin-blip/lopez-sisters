import * as THREE from 'three';

/** Values shared by every shader. */
export const shared = {
  uTime: { value: 0 },
  uRim: { value: new THREE.Color('#cfe8ff') },
  /** the sister being played, seen from the camera */
  uEye: { value: new THREE.Vector3(0, 0, -6) },
};

/**
 * "Toy" material: one draw state for almost everything. Vertex colour carries albedo in rgb and
 * roughness in alpha, so a wooden, glossy or rubber part needs no texture and no extra material.
 */
export function toyMaterial(opts: { sway?: number; rim?: number; open?: boolean } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.85 });
  const sway = opts.sway ?? 0;
  const rim = opts.rim ?? 0.22;
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = shared.uTime;
    s.uniforms.uRim = shared.uRim;
    if (sway) {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          #ifdef USE_INSTANCING
            vec2 swp = instanceMatrix[3].xz;
          #else
            vec2 swp = modelMatrix[3].xz;
          #endif
          float swk = position.y * position.y * ${sway.toFixed(4)};
          transformed.x += sin(uTime * 1.6 + swp.x * .35 + swp.y * .2) * swk;
          transformed.z += cos(uTime * 1.3 + swp.y * .30) * swk * .7;`,
        );
    }
    if (opts.open) {
      // dots of the picture are left out in a tunnel towards her, and close to the lens
      s.uniforms.uEye = shared.uEye;
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uEye;')
        .replace(
          '#include <clipping_planes_fragment>',
          `#include <clipping_planes_fragment>
          vec3 opP = -vViewPosition;
          float opT = clamp(dot(opP, uEye) / dot(uEye, uEye), 0., 1.);
          float opK = max(1. - smoothstep(1.1, 2.2, length(opP - opT * uEye)), 1. - smoothstep(1.6, 3.2, length(opP)));
          opK *= 1. - smoothstep(.82, .95, opT);
          if (opK * .97 > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) discard;`,
        );
    }
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRim;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness;\n#ifdef USE_COLOR_ALPHA\nroughnessFactor *= vColor.a;\n#endif')
      .replace(
        '#include <opaque_fragment>',
        `float rimK = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
        outgoingLight += uRim * rimK * ${rim.toFixed(3)} * (0.35 + 0.65 * diffuseColor.rgb);
        #include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => `toy${sway}|${rim}|${!!opts.open}`;
  return m;
}

/** Lamps, windows, glowing hearts. */
export function glowMaterial(k = 1.25) {
  return new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(k, k, k) });
}

/** Tileable noise. r: fine grain, g/b: gradient for normals, a: blotches. */
export function detailTexture(size = 256): THREE.DataTexture {
  const lattice = (per: number, seed: number) => {
    const g = new Float32Array(per * per);
    let s = seed;
    for (let i = 0; i < g.length; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      g[i] = s / 4294967296;
    }
    return (x: number, y: number) => {
      const fx = (x / size) * per;
      const fy = (y / size) * per;
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      let u = fx - x0;
      let v = fy - y0;
      u = u * u * (3 - 2 * u);
      v = v * v * (3 - 2 * v);
      const at = (i: number, j: number) => g[(((j % per) + per) % per) * per + (((i % per) + per) % per)]!;
      return (at(x0, y0) * (1 - u) + at(x0 + 1, y0) * u) * (1 - v) + (at(x0, y0 + 1) * (1 - u) + at(x0 + 1, y0 + 1) * u) * v;
    };
  };
  const a = lattice(8, 11);
  const b = lattice(21, 23);
  const c = lattice(53, 37);
  const d = lattice(110, 51);
  const f = (x: number, y: number) => a(x, y) * 0.2 + b(x, y) * 0.3 + c(x, y) * 0.3 + d(x, y) * 0.2;
  const px = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const h = f(x, y);
      const i = (y * size + x) * 4;
      px[i] = h * 255;
      px[i + 1] = Math.max(0, Math.min(255, 128 + (f(x + 1, y) - h) * 900));
      px[i + 2] = Math.max(0, Math.min(255, 128 + (f(x, y + 1) - h) * 900));
      px[i + 3] = (a(x, y) * 0.6 + b(x + 40, y + 9) * 0.4) * 255;
    }
  const t = new THREE.DataTexture(px, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** Ground: vertex colour + PBR detail (grain, blotches, bump) from a single small texture. */
export function terrainMaterial(detail: THREE.Texture) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.55 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uDetail = { value: detail };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;\nuniform sampler2D uDetail;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec4 dA = texture2D(uDetail, vWp.xz * .21);
        vec4 dB = texture2D(uDetail, vWp.xz * .031 + .37);
        float sandy = smoothstep(.02, .30, diffuseColor.r - diffuseColor.g + .16);
        diffuseColor.rgb *= mix(.70, 1.30, dA.r) * mix(.80, 1.20, dB.a);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `vec3 bump = vec3(dA.g - .502, 0., dA.b - .502);
        // wind ripples on sand
        float rp = vWp.x * 1.1 + vWp.z * 4.2 + (dB.r - .5) * 9.;
        bump.z += cos(rp) * .07 * sandy;
        normal = normalize(normal - (viewMatrix * vec4(bump * 1.1, 0.)).xyz);`,
      );
  };
  return m;
}

/** Gives a plain geometry the vertex colour layout of the toy material. */
export function paint(g: THREE.BufferGeometry, color: string | ((x: number, y: number, z: number) => THREE.Color), rough = 0.6): THREE.BufferGeometry {
  const p = g.getAttribute('position');
  const c = new Float32Array(p.count * 4);
  const flat = typeof color === 'string' ? new THREE.Color(color) : null;
  for (let i = 0; i < p.count; i++) {
    const k = flat ?? (color as (x: number, y: number, z: number) => THREE.Color)(p.getX(i), p.getY(i), p.getZ(i));
    c[i * 4] = k.r;
    c[i * 4 + 1] = k.g;
    c[i * 4 + 2] = k.b;
    c[i * 4 + 3] = rough;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 4));
  g.deleteAttribute('uv');
  return g;
}
