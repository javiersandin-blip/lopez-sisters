import * as THREE from 'three';
import { damp, rng } from '../engine/math.ts';
import { paint } from '../engine/materials.ts';
import { merge } from '../engine/assets.ts';
import type { Zone } from './terrain.ts';

interface Mood { top: string; mid: string; low: string; sun: string; sunK: number; sky: string; ground: string; hemi: number; near: number; far: number }
const MOODS: Record<Zone, Mood> = {
  placa: { top: '#2a86e0', mid: '#86c8f5', low: '#d9f1fb', sun: '#fff2d6', sunK: 3.4, sky: '#cfe8ff', ground: '#9bbf7a', hemi: 0.72, near: 60, far: 250 },
  platja: { top: '#1b7fe4', mid: '#74cdf4', low: '#e6f8f6', sun: '#fff0cc', sunK: 3.7, sky: '#d4f1ff', ground: '#e8cf9a', hemi: 0.76, near: 75, far: 270 },
  pirineu: { top: '#3a76cc', mid: '#a4c6ea', low: '#fbe6cd', sun: '#ffdfb0', sunK: 3.4, sky: '#cddcf6', ground: '#a8a07a', hemi: 0.68, near: 48, far: 215 },
  illes: { top: '#4d5fd8', mid: '#a9b4f5', low: '#ffd9e6', sun: '#ffe6c8', sunK: 3.3, sky: '#dcd6ff', ground: '#8fb8d8', hemi: 0.79, near: 70, far: 260 },
  andorra: { top: '#2f74d2', mid: '#93c4ef', low: '#e9f3fd', sun: '#fff3df', sunK: 2.9, sky: '#c4dcfa', ground: '#b9cbe4', hemi: 0.62, near: 60, far: 240 },
  garrotxa: { top: '#3f82cf', mid: '#a9cfe6', low: '#fdeccb', sun: '#ffe0a8', sunK: 3.5, sky: '#d8e6ee', ground: '#b9a066', hemi: 0.72, near: 55, far: 235 },
  barcelona: { top: '#2783e2', mid: '#8ccdf4', low: '#fff0dc', sun: '#ffeec4', sunK: 3.6, sky: '#dcefff', ground: '#d6c49c', hemi: 0.76, near: 65, far: 255 },
};

export const SUN_DIR = new THREE.Vector3(0.46, 0.80, 0.52).normalize();

const WHITE = new THREE.Color(1, 1, 1);

export class Sky {
  readonly dome: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  readonly sun = new THREE.DirectionalLight('#fff', 3);
  readonly hemi = new THREE.HemisphereLight('#fff', '#999', 1);
  readonly fog = new THREE.Fog('#fff', 60, 250);
  readonly far: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  private readonly want: Record<string, THREE.Color> = {};
  private mood: Mood = MOODS.placa;
  readonly u = {
    uTop: { value: new THREE.Color(MOODS.placa.top) },
    uMid: { value: new THREE.Color(MOODS.placa.mid) },
    uLow: { value: new THREE.Color(MOODS.placa.low) },
    uSun: { value: SUN_DIR },
    uSunCol: { value: new THREE.Color('#fff6dc') },
  };

  constructor(scene: THREE.Scene, shadow: number) {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: this.u,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `
        varying vec3 vD; uniform vec3 uTop,uMid,uLow,uSun,uSunCol;
        void main(){
          vec3 d = normalize(vD);
          float h = max(d.y, 0.);
          vec3 c = mix(uLow, uMid, smoothstep(0., .22, h));
          c = mix(c, uTop, smoothstep(.12, .75, h));
          float s = max(dot(d, uSun), 0.);
          c += uSunCol * (pow(s, 900.) * 3. + pow(s, 60.) * .28 + pow(s, 8.) * .12);
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), mat);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -10;
    scene.add(this.dome);
    scene.fog = this.fog;

    const s = this.sun;
    s.castShadow = shadow > 0;
    s.shadow.mapSize.set(shadow || 512, shadow || 512);
    const c = s.shadow.camera;
    c.left = c.bottom = -24;
    c.right = c.top = 24;
    c.near = 10;
    c.far = 130;
    s.shadow.normalBias = 0.05;
    s.shadow.bias = -0.0004;
    s.shadow.radius = 3;
    scene.add(s, s.target, this.hemi);

    this.far = new THREE.Mesh(this.ranges(), new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }));
    this.far.matrixAutoUpdate = false;
    scene.add(this.far);
    this.set('placa');
    this.update(10, new THREE.Vector3());
  }

  /** Snowy ranges behind the Pyrenees, already tinted with distance. */
  private ranges() {
    const r = rng(7);
    const list: THREE.BufferGeometry[] = [];
    const rock = new THREE.Color('#7f9cc4');
    const snow = new THREE.Color('#f2f8ff');
    const haze = new THREE.Color('#bcd8ee');
    const tmp = new THREE.Color();
    for (let i = 0; i < 26; i++) {
      const a = -Math.PI / 2 + 0.28 + (i / 25 - 0.5) * 2.1;
      const d = 235 + r() * 70;
      const h = 45 + r() * 52;
      const g = new THREE.ConeGeometry(h * (0.75 + r() * 0.35), h, 9, 7);
      const p = g.getAttribute('position');
      for (let k = 0; k < p.count; k++) {
        const j = (Math.sin(p.getX(k) * 0.7 + i * 3) + Math.cos(p.getZ(k) * 0.6 + i)) * h * 0.035;
        p.setXYZ(k, p.getX(k) + j, p.getY(k) + j * 0.7, p.getZ(k) - j);
      }
      const f = g.toNonIndexed();
      f.computeVertexNormals();
      paint(f, (x, y) => {
        const t = y / h + 0.5;
        const jag = Math.sin(x * 0.5 + i) * 0.07;
        return tmp.copy(t + jag > 0.6 ? snow : rock).lerp(haze, 0.35 + 0.55 * Math.max(0, 1 - t * 1.6));
      });
      f.translate(Math.cos(a) * d, h / 2 - 12, Math.sin(a) * d);
      list.push(f);
    }
    return merge(list);
  }

  set(zone: Zone) {
    const m = (this.mood = MOODS[zone]);
    for (const k of ['top', 'mid', 'low', 'sun', 'sky', 'ground'] as const) (this.want[k] ??= new THREE.Color()).set(m[k]);
  }

  update(dt: number, focus: THREE.Vector3, cam?: THREE.Vector3) {
    const k = damp(1.1, dt);
    const w = this.want;
    this.u.uTop.value.lerp(w.top!, k);
    this.u.uMid.value.lerp(w.mid!, k);
    this.u.uLow.value.lerp(w.low!, k);
    this.sun.color.lerp(w.sun!, k);
    this.hemi.color.lerp(w.sky!, k);
    this.hemi.groundColor.lerp(w.ground!, k);
    this.sun.intensity += (this.mood.sunK - this.sun.intensity) * k;
    this.hemi.intensity += (this.mood.hemi - this.hemi.intensity) * k;
    this.fog.near += (this.mood.near - this.fog.near) * k;
    this.fog.far += (this.mood.far - this.fog.far) * k;
    this.fog.color.copy(this.u.uLow.value).lerp(this.u.uMid.value, 0.45);
    this.far.material.color.copy(this.u.uLow.value).lerp(WHITE, 0.35);
    if (cam) this.dome.position.copy(cam);
    // follow the player in whole shadow texels so that edges do not crawl
    const texel = 48 / this.sun.shadow.mapSize.x;
    const q = 4 * texel;
    const x = Math.round(focus.x / q) * q;
    const y = Math.round(focus.y / q) * q;
    const z = Math.round(focus.z / q) * q;
    this.sun.target.position.set(x, y, z);
    this.sun.position.set(x, y, z).addScaledVector(SUN_DIR, 70);
  }

  /** Soft studio reflections for the glossy plastic look. */
  environment(renderer: THREE.WebGLRenderer): THREE.Texture {
    const s = new THREE.Scene();
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(50, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
        fragmentShader: `varying vec3 vD; void main(){ vec3 d = normalize(vD);
          vec3 c = mix(vec3(.92,.96,1.), vec3(.25,.52,.92), smoothstep(0.,.8,d.y));
          c = mix(vec3(.46,.52,.40), c, smoothstep(-.12,.06,d.y));
          gl_FragColor = vec4(c, 1.); }`,
      }),
    );
    s.add(dome);
    const panel = (x: number, y: number, z: number, w: number, h: number, k: number) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k * 0.95), side: THREE.DoubleSide }));
      p.position.set(x, y, z);
      p.lookAt(0, 0, 0);
      s.add(p);
    };
    panel(18, 26, 18, 14, 14, 9);
    panel(-26, 16, 6, 8, 20, 3);
    panel(4, 18, -28, 22, 7, 2.4);
    const gen = new THREE.PMREMGenerator(renderer);
    const t = gen.fromScene(s, 0.03).texture;
    gen.dispose();
    return t;
  }
}
