import * as THREE from 'three';

/** Values shared by every shader. */
export const shared = {
  uTime: { value: 0 },
  uRim: { value: new THREE.Color('#cfe8ff') },
  /** the sister being played, seen from the camera */
  uEye: { value: new THREE.Vector3(0, 0, -6) },
  /** the details of every surface, one per layer: see CAPA */
  uCapes: { value: null as THREE.DataArrayTexture | null },
  /** who walks on the grass: place, and how much it gives way */
  uPeus: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
  /** centre of the carpet of grass */
  uCentre: { value: new THREE.Vector2() },
  /** trees that somebody has just shaken: place, and seconds since then */
  uSacs: { value: [new THREE.Vector4(0, 0, 0, 9), new THREE.Vector4(0, 0, 0, 9)] },
  /** night, from 0 to 1 */
  uNit: { value: 0 },
  /** a camp fire and a lantern, seen from the camera; w: strength. Real lights would mean other shaders for everything */
  uFoc: { value: [new THREE.Vector4(), new THREE.Vector4()] },
};
/** The same two in the world. Whoever lights them changes k; the game takes them to the camera. */
export const FOCS = [{ x: 0, y: 0, z: 0, k: 0 }, { x: 0, y: 0, z: 0, k: 0 }];
/** Warm light around the fire, before the colour is written. */
const foc = (s: THREE.WebGLProgramParametersWithUniforms) => {
  s.uniforms.uFoc = shared.uFoc;
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform vec4 uFoc[2];')
    .replace('#include <opaque_fragment>', `for (int i = 0; i < 2; i++) if (uFoc[i].w > .001) {
      vec3 fl = uFoc[i].xyz + vViewPosition; float fd = dot(fl, fl);
      // half of the colour of things, half of the fire: green grass does not turn lemon
      outgoingLight += mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3, .55, .15))), .6) * vec3(1.15, .5, .17) * (uFoc[i].w * (max(dot(normal, fl * inversesqrt(fd)), 0.) * .8 + .2) / (1. + fd * .35));
    }
    #include <opaque_fragment>`);
};
export const CAPA = { herba: 0, fulles: 1, sorra: 2, terra: 3, roca: 4, neu: 5, llambordes: 6, fusta: 7 } as const;

/** One layer of the details, with the gradients worked out outside so that it can be asked for inside an if. Mean 1: it multiplies. */
const GLSL_CAPA = `uniform mediump sampler2DArray uCapes;
vec3 capa(float i, vec2 uv, vec2 dx, vec2 dy, float k){ return textureGrad(uCapes, vec3(uv * k, i), dx * k, dy * k).rgb * 2.; }`;
/** Relief from how the light and dark of the detail change on the screen. */
const GLSL_RELLEU = `vec3 relleu(vec3 n, vec3 p, float h, float k){
  vec3 sx = dFdx(p), sy = dFdy(p), r1 = cross(sy, n), r2 = cross(n, sx);
  float d = dot(sx, r1);
  return normalize(abs(d) * n - sign(d) * k * (dFdx(h) * r1 + dFdy(h) * r2)); }`;

/** The picture with the layers one under another, as a texture array. */
export async function capes(url: string): Promise<THREE.DataArrayTexture> {
  const im = new Image();
  im.src = url;
  await im.decode();
  const n = im.width;
  const c = Object.assign(document.createElement('canvas'), { width: n, height: im.height });
  const q = c.getContext('2d', { willReadFrequently: true })!;
  q.drawImage(im, 0, 0);
  const t = new THREE.DataArrayTexture(new Uint8Array(q.getImageData(0, 0, n, im.height).data.buffer), n, n, im.height / n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return (shared.uCapes.value = t);
}

/**
 * "Toy" material: one draw state for almost everything. Vertex colour carries albedo in rgb and
 * roughness in alpha, so a wooden, glossy or rubber part needs no texture and no extra material.
 */
/** detall: real surfaces over the colour. «casa»: wood, stone and plaster, told apart by their colour; «planta»: bark and leaves. */
export function toyMaterial(opts: { sway?: number; rim?: number; open?: boolean; detall?: 'casa' | 'planta'; trepitja?: boolean; vora?: number; sacseja?: boolean } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.85 });
  const sway = opts.sway ?? 0;
  const rim = opts.rim ?? 0.22;
  m.onBeforeCompile = (s) => {
    foc(s);
    s.uniforms.uTime = shared.uTime;
    s.uniforms.uRim = shared.uRim;
    if (opts.detall) {
      s.uniforms.uCapes = shared.uCapes;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vOp, vOn;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOp = position; vOn = normal;');
      const planta = opts.detall === 'planta';
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vOp, vOn;\n${GLSL_CAPA}\n${GLSL_RELLEU}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          // the side that it faces decides the plane; the colour says what it is made of
          vec3 dtN = abs(vOn);
          vec2 dtU = dtN.y > max(dtN.x, dtN.z) ? vOp.xz : dtN.x > dtN.z ? vOp.zy : vOp.xy;
          vec2 dtX = dFdx(vOp.xz) , dtY = dFdy(vOp.xz);
          if (dtN.y <= max(dtN.x, dtN.z)) { dtX = dtN.x > dtN.z ? dFdx(vOp.zy) : dFdx(vOp.xy); dtY = dtN.x > dtN.z ? dFdy(vOp.zy) : dFdy(vOp.xy); }
          vec3 dtC = diffuseColor.rgb;
          float dtMax = max(dtC.r, max(dtC.g, dtC.b)) + 1e-4, dtMin = min(dtC.r, min(dtC.g, dtC.b));
          float dtSat = (dtMax - dtMin) / dtMax;
          float dtMat = smoothstep(.45, .62, vColor.a);
          ${planta
            ? `float dtFusta = step(dtC.g, dtC.r * .82) * step(dtC.b, dtC.g) * (1. - smoothstep(.30, .42, dtMax));
          float dtTronc = 1. - smoothstep(.16, .30, dtSat);
          vec3 dt = dtFusta > .5 ? capa(7., dtU.yx, dtX.yx, dtY.yx, .9) : dtTronc > .5 ? capa(4., dtU, dtX, dtY, .5) : capa(0., dtU, dtX, dtY, .42);
          dt = mix(vec3(1.), dt, dtFusta > .5 ? 1.1 : dtTronc > .5 ? .45 : .85);`
            : `float dtFusta = step(dtC.g, dtC.r * .74) * step(dtC.b, dtC.g * .7) * (1. - smoothstep(.90, .97, dtSat)) * dtMat * (1. - step(.93, vColor.a));
          // the roughest of all is always masonry, whatever its colour: render, brick, tiles
          float dtPedra = max(1. - smoothstep(.42, .58, dtSat), step(.93, vColor.a)) * dtMat;
          vec3 dt = vec3(1.);
          if (dtFusta > .02) dt = mix(dt, capa(7., dtU, dtX, dtY, .8), dtFusta);
          else if (dtPedra > .02) dt = mix(dt, capa(4., dtU, dtX, dtY, .33), dtPedra * (.35 + .4 * (1. - smoothstep(.35, .8, dtMax))));`}
          float dtH = dot(dt, vec3(.3333));
          diffuseColor.rgb *= dt;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal = relleu(normal, -vViewPosition, dtH, .05 * smoothstep(.8, 3.5, length(vViewPosition)));`);
    }
    if (opts.sacseja) {
      s.uniforms.uSacs = shared.uSacs;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uSacs[2];');
    }
    if (opts.vora) {
      s.uniforms.uCentre = shared.uCentre;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uCentre;');
    }
    if (opts.trepitja) {
      // the blades lean away from the feet of whoever walks by
      s.uniforms.uPeus = shared.uPeus;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uPeus[3];');
    }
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
          transformed.z += cos(uTime * 1.3 + swp.y * .30) * swk * .7;
          ${opts.sacseja ? `for (int i = 0; i < 2; i++) {
            vec2 scD = instanceMatrix[3].xz - uSacs[i].xy;
            if (dot(scD, scD) < .6 && uSacs[i].w < 2.) {
              float scK = sin(uSacs[i].w * 24.) * exp(-uSacs[i].w * 3.2) * max(position.y - .3, 0.) * .05;
              transformed.xz += vec2(scK, scK * .6);
            }
          }` : ''}
          ${opts.vora ? `transformed *= smoothstep(${opts.vora.toFixed(1)}, ${(opts.vora * 0.72).toFixed(1)}, distance(instanceMatrix[3].xz, uCentre));` : ''}
          ${opts.trepitja ? `mat3 tpM = mat3(instanceMatrix);
          for (int i = 0; i < 3; i++) {
            vec3 tpD = instanceMatrix[3].xyz - uPeus[i].xyz;
            float tpL = length(tpD.xz) + .001;
            float tpK = uPeus[i].w * (1. - smoothstep(.15, .95, tpL)) * (1. - smoothstep(.5, 1.2, abs(tpD.y))) * smoothstep(0., .25, position.y);
            transformed += (transpose(tpM) * vec3(tpD.x / tpL * .34, -.16, tpD.z / tpL * .34)) * tpK / dot(tpM[0], tpM[0]);
          }` : ''}`,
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
  m.customProgramCacheKey = () => `toy${sway}|${rim}|${!!opts.open}|${opts.detall ?? ''}|${!!opts.trepitja}|${opts.vora ?? ''}|${!!opts.sacseja}`;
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
    foc(s);
    s.uniforms.uDetail = { value: detail };
    s.uniforms.uCapes = shared.uCapes;
    s.uniforms.uTime = shared.uTime;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;\nattribute vec4 pesA;\nattribute vec4 pesB;\nvarying vec4 vPa;\nvarying vec2 vPb;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position; vPa = pesA; vPb = pesB.xy;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWp;\nvarying vec4 vPa;\nvarying vec2 vPb;\nuniform sampler2D uDetail;\nuniform float uTime;\n${GLSL_CAPA}\n${GLSL_RELLEU}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec4 dA = texture2D(uDetail, vWp.xz * .21);
        vec4 dB = texture2D(uDetail, vWp.xz * .031 + .37);
        // what the ground is made of; where two meet, the edge is torn by the noise
        vec4 pA = vPa; vec2 pB = vPb;
        float pH = max(0., 1. - pA.x - pA.y - pA.z - pA.w - pB.x - pB.y);
        float rip = (dA.r - .5) * 1.5;
        pA = max(pA + pA * (1. - pA) * rip * 2., 0.); pB = max(pB + pB * (1. - pB) * rip * 2., 0.);
        float pT = pH + pA.x + pA.y + pA.z + pA.w + pB.x + pB.y + 1e-4;
        pH /= pT; pA /= pT; pB /= pT;
        vec2 gx = dFdx(vWp.xz), gy = dFdy(vWp.xz);
        vec3 dt = vec3(0.);
        if (pH > .02) dt += pH * mix(capa(0., vWp.xz, gx, gy, .30), capa(0., vWp.zx, gx.yx, gy.yx, .113), .35);
        if (pA.x > .02) dt += pA.x * capa(1., vWp.xz, gx, gy, .26);
        if (pA.y > .02) dt += pA.y * capa(2., vWp.xz, gx, gy, .17);
        if (pA.z > .02) dt += pA.z * mix(capa(3., vWp.xz, gx, gy, .21), capa(3., vWp.zx * vec2(1., -1.), gx.yx * vec2(1., -1.), gy.yx * vec2(1., -1.), .13), .5);
        if (pA.w > .02) {
          vec3 rn = abs(cross(dFdx(vWp), dFdy(vWp)));
          bool rx = rn.x > rn.z;
          vec2 ru = rx ? vWp.zy : vWp.xy;
          dt += pA.w * capa(4., ru, rx ? dFdx(vWp.zy) : dFdx(vWp.xy), rx ? dFdy(vWp.zy) : dFdy(vWp.xy), .105);
        }
        if (pB.x > .02) dt += pB.x * capa(5., vWp.xz, gx, gy, .13);
        if (pB.y > .02) dt += pB.y * capa(6., vWp.xz, gx, gy, .30);
        float dtH = dot(dt, vec3(.3333));
        // the shade of the clouds goes by
        float nv = texture2D(uDetail, vWp.xz * .0062 + uTime * vec2(.0011, .0006)).a;
        diffuseColor.rgb *= dt * mix(.80, 1.20, dB.a) * mix(1., .84, smoothstep(.52, .66, nv));`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `normal = relleu(normal, -vViewPosition, dtH, .05 + .10 * pA.w + .05 * pB.y);`,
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
