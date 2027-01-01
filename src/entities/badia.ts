/** The bay to dive in, to be seen: sand, light of the waves, the surface from below, reef, ship and animals. Rules in fons.ts. */
import * as THREE from 'three';
import { merge } from '../engine/assets.ts';
import { paint, shared, toyMaterial } from '../engine/materials.ts';
import { hyp, rng, smooth } from '../engine/math.ts';
import { part } from '../worlds/roadview.ts';
import { BADIA, BESTIES, bestia, BROLLADORS, CERCLES, COFRE, fonsA, PERLES, RADI, ROQUES, VAIXELL } from './fons.ts';
import type { Game } from './game.ts';
import { fet } from './viatge.ts';

const O = new THREE.Object3D();
const C = new THREE.Color();
const Q = { x: 0, y: 0, z: 0, yaw: 0 };
/** colour of the water far away, as it is seen on the screen: fog and background have to be the same */
export const AIGUA = '#2fa3c8';
const RGB = '.184, .639, .784';

/** Toy material with the net of light that the waves draw on the bottom; `sorra` adds the grain of the sand. */
function marMaterial(sorra = false) {
  const m = toyMaterial({ rim: 0.3 });
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r);
    s.uniforms.uTime = shared.uTime;
    if (sorra) s.uniforms.uCapes = shared.uCapes;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMar;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 mrP = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        mrP = instanceMatrix * mrP;
      #endif
      vMar = (modelMatrix * mrP).xyz;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
      varying vec3 vMar; uniform float uTime;
      ${sorra ? 'uniform mediump sampler2DArray uCapes;' : ''}
      float xarxa(vec2 q, float t){
        vec2 p = mod(q, 6.2831853) - 250., i = p; float c = 1.;
        for (int n = 0; n < 3; n++) {
          float k = t * (1. - 3.5 / float(n + 1));
          i = p + vec2(cos(k - i.x) + sin(k + i.y), sin(k - i.y) + cos(k + i.x));
          c += 1. / length(vec2(p.x / (sin(i.x + k) / .005), p.y / (cos(i.y + k) / .005)));
        }
        c = 1.17 - pow(c / 3., 1.4);
        return pow(abs(c), 6.);
      }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${sorra ? 'diffuseColor.rgb *= mix(vec3(1.), texture(uCapes, vec3(vMar.xz * .16, 2.)).rgb * 2., .8);' : ''}`)
      .replace('#include <tonemapping_fragment>', `
        float mrU = max(inverseTransformDirection(normal, viewMatrix).y, 0.);
        gl_FragColor.rgb += diffuseColor.rgb * vec3(.85, 1., .9) * min(xarxa(vMar.xz * 1.5, uTime * .6), 1.5) * mrU * 2.4 * smoothstep(-16., -3., vMar.y);
        #include <tonemapping_fragment>`);
  };
  m.customProgramCacheKey = () => `mar${sorra}`;
  return m;
}

/** What does not change with the light: the background, the surface and the rays. Colours as they are on the screen. */
const fons = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec3 vD; void main(){ float h = normalize(vD).y;
    vec3 c = mix(vec3(${RGB}), vec3(.60, .92, .95), smoothstep(.02, .8, h));
    gl_FragColor = vec4(mix(c, vec3(.05, .33, .55), smoothstep(.0, -.8, h)), 1.); }`,
});
const pell = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, fog: false,
  uniforms: { uTime: shared.uTime },
  vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `varying vec3 vW; uniform float uTime;
    void main(){
      vec3 v = vW - cameraPosition; float d = length(v); float up = v.y / d;
      vec2 p = vW.xz;
      float a = sin(p.x * 1.1 + uTime * 1.3 + sin(p.y * .9 + uTime)) + sin(p.y * 1.4 - uTime * 1.1 + sin(p.x * .7 - uTime * .8)) + sin((p.x + p.y) * .6 + uTime * .7);
      float l = pow(.5 + a / 6., 3.);
      // right above, the round window to the sky; further away the surface is a mirror of the sea
      float w = smoothstep(.55, .82, up + a * .02);
      vec3 c = mix(vec3(.20, .66, .78) + l * vec3(.35, .32, .22), vec3(.80, .97, .98) + l * .2, w);
      gl_FragColor = vec4(mix(c, vec3(${RGB}), smoothstep(9., 30., d)), 1.);
    }`,
});
const raigs = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  uniforms: { uTime: shared.uTime },
  vertexShader: `varying vec2 vU; varying float vK; uniform float uTime;
    void main(){ vU = uv; vec3 o = instanceMatrix[3].xyz; float w = instanceMatrix[0][0];
      vec4 b = modelMatrix * vec4(o, 1.);
      // always facing her, and leaning as the sun does
      vec2 f = normalize(cameraPosition.xz - b.xz); vec3 r = vec3(f.y, 0., -f.x);
      float y = uv.y; b.xyz += r * position.x * w * (1.5 - y * .6) + vec3(-.35, -1., -.25) * (1. - y) * 9.;
      float d = distance(b.xz, cameraPosition.xz);
      vK = (.5 + .5 * sin(uTime * .5 + o.x * 3.1)) * smoothstep(1.5, 5., d) * smoothstep(26., 12., d);
      gl_Position = projectionMatrix * viewMatrix * b; }`,
  fragmentShader: 'varying vec2 vU; varying float vK; void main(){ float e = sin(vU.x * 3.1416); gl_FragColor = vec4(vec3(.75, .95, .9) * e * e * smoothstep(0., .9, vU.y) * vK * .17, 1.); }',
});

export class Badia {
  readonly group = new THREE.Group();
  readonly mat = marMaterial();
  readonly cloisses: THREE.InstancedMesh;
  readonly tapes: THREE.InstancedMesh;
  readonly perles: THREE.InstancedMesh;
  readonly cercles: THREE.InstancedMesh;
  readonly besties: Record<string, THREE.Object3D> = {};
  readonly cofre = new THREE.Group();
  readonly tapa: THREE.Mesh;
  readonly daurat: THREE.Mesh;
  private readonly cel: THREE.Mesh;
  private readonly banc: THREE.InstancedMesh;
  private readonly bancs: THREE.InstancedMesh;
  private readonly bombolles: THREE.InstancedMesh;

  constructor(game: Game) {
    const { view } = game;
    const G = this.group;
    G.position.set(BADIA.x, 0, BADIA.z);
    const r = rng(77);
    const geo = (n: string, low = false) => (low ? view.assets.get(n).low : view.assets.get(n).toy);
    const many = (n: string | THREE.BufferGeometry, k: number, low = false, ombra = false) => {
      const m = new THREE.InstancedMesh(typeof n === 'string' ? geo(n, low) : n, this.mat, k);
      m.castShadow = ombra;
      m.receiveShadow = true;
      if (ombra) m.customDepthMaterial = view.depthMany;
      m.frustumCulled = false;
      G.add(m);
      return m;
    };
    const put = (m: THREE.InstancedMesh, i: number, x: number, y: number, z: number, yaw = 0, s = 1, color?: string) => {
      O.position.set(x, y, z);
      O.rotation.set(0, yaw, 0);
      O.scale.setScalar(s);
      O.updateMatrix();
      m.setMatrixAt(i, O.matrix);
      if (color) m.setColorAt(i, C.set(color));
    };
    // background, always around the camera
    this.cel = new THREE.Mesh(new THREE.SphereGeometry(44, 24, 16), fons());
    this.cel.renderOrder = -5;
    this.cel.frustumCulled = false;
    const dalt = new THREE.Mesh(new THREE.CircleGeometry(46, 40).rotateX(-Math.PI / 2), pell());
    dalt.position.y = -0.12;
    G.add(this.cel, dalt);

    // the bottom
    const s = new THREE.PlaneGeometry(76, 76, 84, 84).rotateX(-Math.PI / 2);
    const p = s.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setY(i, fonsA(p.getX(i), p.getZ(i)));
    s.computeVertexNormals();
    const [sorra, fosc, roca] = ['#f6dcc2', '#a8b597', '#98a09c'].map((c) => new THREE.Color(c));
    paint(s, (x, y, z) => {
      const taca = smooth(0.25, 0.75, Math.sin(x * 0.31 + 1.1) * Math.cos(z * 0.27 - 0.4) * 0.5 + 0.5);
      return C.copy(sorra!).lerp(fosc!, taca * 0.45 * smooth(-4, -8, y)).lerp(roca!, smooth(27, 33, hyp(x, z)) * 0.8);
    }, 0.9);
    const terra = new THREE.Mesh(s, marMaterial(true));
    terra.receiveShadow = true;
    G.add(terra);

    // rocks that stop her, and a ring of them where the bay ends
    const vora = 22;
    const roques = [many('roca1', 20, false, true), many('roca2', 20, false, true)];
    const nr = [0, 0];
    const roc = (x: number, z: number, k: number, j: number) => put(roques[j]!, nr[j]!++, x, fonsA(x, z) - 0.35, z, r() * 6.3, k, ['#b7c4bb', '#a7b7bd', '#c4bfae'][Math.floor(r() * 3)]!);
    const mides = roques.map((m) => {
      m.geometry.computeBoundingBox();
      const b = m.geometry.boundingBox!;
      return Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2;
    });
    ROQUES.forEach((q, i) => roc(q.x, q.z, (q.r * 1.12) / mides[i % 2]!, i % 2));
    for (let i = 0; i < vora; i++) {
      const a = (i / vora) * Math.PI * 2 + r() * 0.15;
      const d = RADI + 0.6 + r() * 2.2;
      roc(Math.sin(a) * d, Math.cos(a) * d, (2.3 + r() * 1.5) / mides[i % 2]!, i % 2);
    }
    roques.forEach((m, j) => (m.count = nr[j]!));

    // corals on the sides of the rocks and here and there
    const llocs: [number, number][] = [];
    for (const q of ROQUES) for (let k = 0; k < 3; k++) {
      const a = r() * 6.3;
      llocs.push([q.x + Math.sin(a) * (q.r + 0.4 + r() * 0.5), q.z + Math.cos(a) * (q.r + 0.4 + r() * 0.5)]);
    }
    for (let k = 0; k < 14; k++) {
      const [a, d] = [r() * 6.3, 7 + r() * 20];
      llocs.push([Math.sin(a) * d, Math.cos(a) * d]);
    }
    const lliures = llocs.filter(([x, z]) => ![...PERLES, COFRE, ...BROLLADORS].some((q) => hyp(q.x - x, q.z - z) < 1.6) && hyp(x - VAIXELL.x, z - VAIXELL.z) > 5);
    const cor = [many('corall', lliures.length, true), many('corall2', lliures.length, true)];
    const nc = [0, 0];
    lliures.forEach(([x, z], i) => put(cor[i % 2]!, nc[i % 2]!++, x, fonsA(x, z) - 0.06, z, r() * 6.3, 0.9 + r() * 0.9, ['#ffffff', '#ffd0e0', '#ffe3b0', '#d9ccff'][i % 4]!));
    cor.forEach((m, j) => (m.count = nc[j]!));

    // meadows of sea grass, that follow the swell
    const alga = new THREE.InstancedMesh(geo('posidonia', true), toyMaterial({ sway: 0.16, rim: 0.3 }), 130);
    alga.receiveShadow = true;
    alga.frustumCulled = false;
    let na = 0;
    for (const [x0, z0, rr] of [[-20, 3, 6], [8, 5, 5], [-6, 20, 6], [21, 4, 4], [-22, -12, 5], [10, 23, 5]] as const)
      for (let k = 0; k < 21; k++) {
        const [a, d] = [r() * 6.3, Math.sqrt(r()) * rr];
        const [x, z] = [x0 + Math.sin(a) * d, z0 + Math.cos(a) * d];
        if (ROQUES.some((q) => hyp(q.x - x, q.z - z) < q.r + 0.3) || PERLES.some((q) => hyp(q.x - x, q.z - z) < 1.3)) continue;
        put(alga, na++, x, fonsA(x, z) - 0.05, z, r() * 6.3, 1 + r() * 0.7);
      }
    alga.count = na;
    G.add(alga);

    // the ship, and what fell from it
    const nau = view.mesh('vaixell');
    nau.traverse((o) => o instanceof THREE.Mesh && o.material === view.toy && (o.material = this.mat));
    nau.position.set(VAIXELL.x, fonsA(VAIXELL.x, VAIXELL.z) + 0.15, VAIXELL.z);
    nau.rotation.set(0.07, VAIXELL.yaw, 0.2, 'YXZ');
    G.add(nau);
    const gerres = many('amfora', 7, false, true);
    [[10.4, -12, 1.4], [7, -8.6, 0], [-3, -9.5, 1.5], [-1.5, -17.5, 1.2], [11.6, -14.8, 0], [-16.5, 6.5, 1.5], [13, 14, 1.4]].forEach(([x, z, cau], i) => {
      O.position.set(x!, fonsA(x!, z!) + (cau ? 0.12 : 0.3), z!);
      O.rotation.set(cau!, i * 1.9, 0.2, 'YXZ');
      O.scale.setScalar(1.25);
      O.updateMatrix();
      gerres.setMatrixAt(i, O.matrix);
    });
    const ferro = '#e9b54a';
    const caixa = new THREE.Mesh(merge([part(new THREE.BoxGeometry(1.3, 0.6, 0.85).translate(0, 0.3, 0), '#8a5230', 0.7), ...[-0.5, 0, 0.5].map((x) => part(new THREE.BoxGeometry(0.1, 0.64, 0.9).translate(x, 0.3, 0), ferro, 0.3)),
      part(new THREE.SphereGeometry(0.56, 16, 8).scale(1, 0.34, 0.66).translate(0, 0.58, 0), '#ffd23e', 0.2)]), this.mat);
    const volta = (w: number, rr: number) => new THREE.CylinderGeometry(rr, rr, w, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.8, 1).translate(0, 0, 0.425);
    this.tapa = new THREE.Mesh(merge([part(volta(1.3, 0.425), '#9a5f38', 0.7), ...[-0.5, 0, 0.5].map((x) => part(volta(0.1, 0.46).translate(x, 0, 0), ferro, 0.3)), part(new THREE.BoxGeometry(0.2, 0.24, 0.08).translate(0, 0, 0.88), ferro, 0.25)]), this.mat);
    this.tapa.position.set(0, 0.6, -0.425);
    caixa.castShadow = this.tapa.castShadow = true;
    this.cofre.add(caixa, this.tapa);
    this.cofre.position.set(COFRE.x, COFRE.y - 0.12, COFRE.z);
    this.cofre.rotation.y = -0.5;
    G.add(this.cofre);

    // the animals of the pictures
    for (const { id } of BESTIES) {
      if (id === 'peix') continue;
      const m = view.mesh(id);
      m.traverse((o) => o instanceof THREE.Mesh && o.material === view.toy && (o.material = this.mat));
      m.scale.setScalar({ estrella_mar: 1.5, pop: 1.5, cavall_mar: 1.5, morena: 1.3, manta: 1.9 }[id]);
      this.besties[id] = m;
      G.add(m);
    }
    this.banc = many('peix', 16);
    this.bancs = many('peix', 36);
    for (let i = 0; i < 16; i++) this.banc.setColorAt(i, C.set(i % 3 ? '#ffb02e' : '#ffd84d'));
    for (let i = 0; i < 36; i++) this.bancs.setColorAt(i, C.set(['#5ad1f2', '#ff7f6e', '#c79bff'][Math.floor(i / 12)]!));

    // what is looked for
    this.cloisses = many('cloissa', PERLES.length, false, true);
    this.tapes = many('cloissa_t', PERLES.length, false, true);
    this.perles = many(part(new THREE.SphereGeometry(0.17, 18, 12), '#fff4fa', 0.06), PERLES.length);
    this.cercles = many(part(new THREE.TorusGeometry(1.5, 0.11, 10, 40), '#ffffff', 0.1), CERCLES.length);
    this.daurat = new THREE.Mesh(geo('peix'), new THREE.MeshStandardMaterial({ color: '#ffce3a', emissive: '#ff9d12', emissiveIntensity: 0.55, roughness: 0.25 }));
    this.daurat.scale.setScalar(3);
    G.add(this.daurat);

    // columns of air
    this.bombolles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: '#eafcff', roughness: 0.05, transparent: true, opacity: 0.5, depthWrite: false, emissive: '#9fe6f2', emissiveIntensity: 0.25 }), BROLLADORS.length * 16);
    this.bombolles.frustumCulled = false;
    G.add(this.bombolles);
    const llum = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), raigs(), 16);
    for (let i = 0; i < 16; i++) {
      const [a, d] = [i * 2.4, 4 + ((i * 7) % 22)];
      put(llum, i, Math.sin(a) * d, 0, Math.cos(a) * d, 0, 1.2 + (i % 4) * 0.7);
    }
    llum.frustumCulled = false;
    llum.renderOrder = 6;
    G.add(llum);
    G.visible = false;
    G.updateMatrixWorld(true);
  }

  update(t: number, cam: THREE.Vector3) {
    this.cel.position.set(cam.x - BADIA.x, cam.y, cam.z - BADIA.z);
    for (const { id } of BESTIES) {
      bestia(id, t, Q);
      if (id === 'peix') {
        for (let i = 0; i < 16; i++) this.peix(this.banc, i, Q.x + Math.sin(i * 2.4) * (0.4 + (i % 5) * 0.28), Q.y + Math.sin(i * 1.7 + t * 1.2) * 0.35 + (i % 4) * 0.2 - 0.2, Q.z + Math.cos(i * 2.4) * (0.4 + (i % 5) * 0.28), Q.yaw + Math.sin(t * 7 + i) * 0.16, 1.15);
        continue;
      }
      const m = this.besties[id]!;
      m.position.set(Q.x, Q.y, Q.z);
      m.rotation.set(0, Q.yaw, 0);
      if (id === 'manta') {
        m.rotation.z = Math.sin(t * 1.4) * 0.1;
        m.scale.set(1.9, 1.9 * (1 + Math.sin(t * 2.2) * 0.9), 1.9);
      } else if (id === 'pop') m.scale.set(1.5 - Math.sin(t * 1.8) * 0.06, 1.5 + Math.sin(t * 1.8) * 0.1, 1.5 - Math.sin(t * 1.8) * 0.06);
      else if (id === 'morena') m.position.addScaledVector(O.position.set(Math.sin(Q.yaw), 0, Math.cos(Q.yaw)), Math.sin(t * 0.8) * 0.3 + 0.2);
    }
    for (let i = 0; i < 36; i++) {
      const b = Math.floor(i / 12);
      const a = t * [0.16, -0.12, 0.2][b]! + b * 2 + (i % 12) * 0.045;
      const rr = [19, 23, 14][b]! + Math.sin(i * 5) * 0.9;
      this.peix(this.bancs, i, Math.sin(a) * rr, [-3.4, -4.6, -2.4][b]! + Math.sin(i * 3 + t * 0.9) * 0.6, Math.cos(a) * rr, a + (b === 1 ? -Math.PI / 2 : Math.PI / 2) + Math.sin(t * 6 + i) * 0.14, 0.9);
    }
    this.banc.instanceMatrix.needsUpdate = this.bancs.instanceMatrix.needsUpdate = true;
    O.rotation.set(0, 0, 0);
    for (let i = 0; i < this.bombolles.count; i++) {
      const b = BROLLADORS[Math.floor(i / 16)]!;
      const y0 = fonsA(b.x, b.z);
      const k = (t * 0.17 + (i % 16) / 16 + Math.sin(i * 9.1) * 0.03 + 1) % 1;
      O.position.set(b.x + Math.sin(i * 4 + t * 2.1) * (0.18 + k * 0.55), y0 * (1 - k) - 0.2, b.z + Math.cos(i * 7 + t * 1.8) * (0.18 + k * 0.55));
      O.scale.setScalar((0.06 + (i % 5) * 0.03) * (0.6 + k * 1.3));
      O.updateMatrix();
      this.bombolles.setMatrixAt(i, O.matrix);
    }
    this.bombolles.instanceMatrix.needsUpdate = true;
  }
  private peix(m: THREE.InstancedMesh, i: number, x: number, y: number, z: number, yaw: number, s: number) {
    O.position.set(x, y, z);
    O.rotation.set(0, yaw, 0);
    O.scale.setScalar(s);
    O.updateMatrix();
    m.setMatrixAt(i, O.matrix);
  }

  /** Clams: how open each one is, and whether the pearl is still there. */
  posaCloisses(n: number, oberta: readonly number[], feta: (i: number) => boolean, t: number) {
    this.cloisses.count = this.tapes.count = this.perles.count = n;
    for (let i = 0; i < n; i++) {
      const q = PERLES[i]!;
      const s = 1.35;
      const yaw = i * 1.7;
      O.position.set(q.x, q.y + 0.12, q.z);
      O.rotation.set(0, yaw, 0, 'YXZ');
      O.scale.setScalar(s);
      O.updateMatrix();
      this.cloisses.setMatrixAt(i, O.matrix);
      // the lid turns around the back
      O.rotation.x = -(oberta[i]! * 0.95 + 0.06 + Math.sin(t * 1.5 + i) * 0.04);
      O.position.x -= Math.sin(yaw) * 0.28 * s;
      O.position.z -= Math.cos(yaw) * 0.28 * s;
      O.position.y += 0.02;
      O.updateMatrix();
      this.tapes.setMatrixAt(i, O.matrix);
      O.rotation.set(0, 0, 0);
      O.position.set(q.x, q.y + 0.3, q.z);
      O.scale.setScalar(feta(i) ? 0 : 1);
      O.updateMatrix();
      this.perles.setMatrixAt(i, O.matrix);
    }
    fet(this.cloisses);
    fet(this.tapes);
    fet(this.perles);
  }
  posaCercles(n: number, k: number, t: number) {
    this.cercles.count = n;
    for (let i = 0; i < n; i++) {
      const q = CERCLES[i]!;
      const a = CERCLES[Math.max(0, i - 1)]!;
      const b = CERCLES[Math.min(n - 1, i + 1)]!;
      O.position.set(q.x, q.y + Math.sin(t * 1.1 + i) * 0.08, q.z);
      O.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z), 0);
      O.scale.setScalar(i < k ? 0 : i === k ? 1.08 + Math.sin(t * 5) * 0.06 : 0.9);
      O.updateMatrix();
      this.cercles.setMatrixAt(i, O.matrix);
      this.cercles.setColorAt(i, C.set(i === k ? '#ffd83d' : '#c9f4ff'));
    }
    fet(this.cercles);
    if (this.cercles.instanceColor) this.cercles.instanceColor.needsUpdate = true;
  }
}
