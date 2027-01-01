import * as THREE from 'three';
import { shared } from '../engine/materials.ts';
import { SUN_DIR, type Sky } from './sky.ts';
import type { Terrain } from './terrain.ts';

/** Stylised sea: depth tint, sky reflection by Fresnel, sun glitter, caustics and shore foam. */
export function makeSea(terrain: Terrain, detail: THREE.Texture, sky: Sky): THREE.Mesh {
  const n = terrain.nx + 1;
  const px = new Uint8Array(terrain.h.length);
  for (let i = 0; i < px.length; i++) px[i] = Math.max(0, Math.min(255, (-terrain.h[i]! / 7) * 255));
  const depth = new THREE.DataTexture(px, n, terrain.nz + 1, THREE.RedFormat);
  depth.magFilter = depth.minFilter = THREE.LinearFilter;
  depth.unpackAlignment = 1;
  depth.needsUpdate = true;

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    fog: true,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uTime: shared.uTime,
      uDepth: { value: depth },
      uMon: { value: new THREE.Vector4(terrain.x0, terrain.z0, terrain.nx * terrain.cell, terrain.nz * terrain.cell) },
      uDetail: { value: detail },
      uTop: sky.u.uTop,
      uMid: sky.u.uMid,
      uLow: sky.u.uLow,
      uSun: { value: SUN_DIR },
      uNit: shared.uNit,
    },
    vertexShader: `
      varying vec3 vW; uniform float uTime;
      #include <fog_pars_vertex>
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.);
        w.y += sin(w.x * .22 + uTime * 1.1) * .045 + cos(w.z * .27 + uTime * .9) * .045;
        vW = w.xyz;
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      varying vec3 vW; uniform float uTime, uNit; uniform sampler2D uDepth, uDetail;
      uniform vec3 uTop, uMid, uLow, uSun; uniform vec4 uMon;
      #include <common>
      #include <fog_pars_fragment>
      void main(){
        vec2 uv = (vW.xz - uMon.xy) / uMon.zw;
        float inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
        float d = mix(7., texture2D(uDepth, clamp(uv, 0., 1.)).r * 7., inside);
        vec2 p = vW.xz;
        vec4 a = texture2D(uDetail, p * .055 + vec2(uTime * .012, uTime * .008));
        vec4 b = texture2D(uDetail, p * .10 - vec2(uTime * .015, -uTime * .010) + .4);
        vec2 g = (a.gb + b.gb - 1.004);
        vec3 V = normalize(cameraPosition - vW);
        float dist = length(cameraPosition - vW);
        vec3 N = normalize(vec3(-g.x * 1.25, 1., -g.y * 1.25));
        N = normalize(mix(N, vec3(0.,1.,0.), smoothstep(30., 160., dist) * .7));
        vec3 col = mix(vec3(.36,.88,.80), vec3(.05,.60,.74), smoothstep(.1, 2.2, d));
        col = mix(col, vec3(.02,.27,.58), smoothstep(1.8, 6.5, d));
        // caustics on the shallow bottom
        float ca = 1. - abs(a.r + b.r - 1.) * 9.;
        col += vec3(.75,.95,.80) * pow(max(ca, 0.), 3.) * .30 * (1. - smoothstep(.2, 2.6, d));
        col *= mix(vec3(1.), vec3(.16,.22,.42), uNit);
        // sky
        vec3 R = reflect(-V, N);
        float h = max(R.y, 0.);
        vec3 skyc = mix(uLow, uMid, smoothstep(0., .25, h));
        skyc = mix(skyc, uTop, smoothstep(.15, .8, h));
        float fr = .03 + .75 * pow(1. - max(dot(N, V), 0.), 4.);
        col = mix(col, skyc, fr);
        float sp = max(dot(R, uSun), 0.);
        col += vec3(1.,.95,.8) * (pow(sp, 420.) * 5. + pow(sp, 40.) * .16);
        // foam: soft bands that breathe on the shore
        float wob = (a.r - .5) * .9 + (b.a - .5) * .5;
        float edge = d + wob * .35;
        float wave = .5 + .5 * sin(edge * 9. + uTime * 1.35);
        float foam = (1. - smoothstep(.02, .16, edge)) + (1. - smoothstep(.15, .75, edge)) * smoothstep(.70, .95, wave) * .75;
        foam += smoothstep(.60, .70, a.r * .55 + b.r * .55) * .12;
        col = mix(col, vec3(1.), clamp(foam, 0., 1.) * .88);
        float al = max(smoothstep(.0, .55, d) * .55 + smoothstep(.4, 3., d) * .42, clamp(foam, 0., 1.) * .85) * smoothstep(-.01, .05, d);
        gl_FragColor = vec4(col, al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900, 90, 90).rotateX(-Math.PI / 2), mat);
  sea.frustumCulled = false;
  sea.renderOrder = 2;
  return sea;
}

/** Waterfall sheet and pond, sharing one scrolling shader. */
export function makeFalls(detail: THREE.Texture): THREE.Group {
  const mat = (speed: number, alpha: number) =>
    new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      uniforms: { uTime: shared.uTime, uDetail: { value: detail }, uS: { value: speed }, uA: { value: alpha } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `
        varying vec2 vUv; uniform float uTime, uS, uA; uniform sampler2D uDetail;
        void main(){
          float a = texture2D(uDetail, vec2(vUv.x * 1.1, vUv.y * .35 + uTime * uS)).r;
          float b = texture2D(uDetail, vec2(vUv.x * 2.3 + .3, vUv.y * .6 + uTime * uS * 1.5)).r;
          float f = smoothstep(.42, .66, a * .6 + b * .45);
          vec3 c = mix(vec3(.28,.74,.90), vec3(1.), f);
          float e = smoothstep(0., .12, vUv.x) * smoothstep(1., .88, vUv.x);
          float foot = smoothstep(.14, 0., vUv.y);
          c = mix(c, vec3(1.), foot);
          gl_FragColor = vec4(c, (uA + f * .35) * e);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
  const g = new THREE.Group();
  // curved sheet: from the upper plateau lip to the pond
  const sheet = new THREE.PlaneGeometry(6.4, 1, 10, 18);
  const p = sheet.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const t = 0.5 - p.getY(i); // 0 top .. 1 bottom
    const x = p.getX(i) * (1 + t * 0.12);
    const out = Math.min(1, t * 3.2);
    p.setXYZ(i, 32 + x, 20.35 - Math.pow(t, 1.35) * 10.3, -65.2 + out * 5.6 + t * 0.7 + Math.cos(p.getX(i)) * 0.18);
  }
  g.add(new THREE.Mesh(sheet, mat(0.55, 0.62)));
  const stream = new THREE.PlaneGeometry(5, 7, 1, 1).rotateX(-Math.PI / 2);
  stream.translate(32, 20.12, -68.4);
  g.add(new THREE.Mesh(stream, mat(0.16, 0.7)));
  g.children.forEach((c) => (c.renderOrder = 4));
  return g;
}
