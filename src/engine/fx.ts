/** Particles, footprints, blob shadows, light beams. */
import * as THREE from 'three';
import { shared } from './materials.ts';

const MAX = 420;
export interface Burst {
  n: number;
  color: string | string[];
  size?: number;
  speed?: number;
  up?: number;
  life?: number;
  gravity?: number;
  spread?: number;
  /** 0 soft dot, 1 star, 2 confetti square, 3 heart (always upright) */
  kind?: 0 | 1 | 2 | 3;
  flat?: boolean;
  alpha?: number;
}

export class Fx {
  private readonly pos = new Float32Array(MAX * 3);
  private readonly col = new Float32Array(MAX * 4);
  private readonly dat = new Float32Array(MAX * 3);
  private readonly vel = new Float32Array(MAX * 3);
  private readonly life = new Float32Array(MAX);
  private readonly full = new Float32Array(MAX);
  private readonly grav = new Float32Array(MAX);
  private readonly size = new Float32Array(MAX);
  private readonly alpha = new Float32Array(MAX);
  private next = 0;
  private readonly pts: THREE.Points;
  private readonly prints: THREE.InstancedMesh;
  private printI = 0;
  private readonly blobs: THREE.Mesh[] = [];
  private readonly scene: THREE.Scene;
  private readonly c = new THREE.Color();
  private readonly o = new THREE.Object3D();
  readonly uScale = { value: 600 };

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aCol', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aDat', new THREE.BufferAttribute(this.dat, 3).setUsage(THREE.DynamicDrawUsage));
    this.pts = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uScale: this.uScale },
        vertexShader: `attribute vec4 aCol; attribute vec3 aDat; varying vec4 vC; varying vec2 vK; uniform float uScale;
          void main(){ vC = aCol; vK = aDat.yz; vec4 mv = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mv; gl_PointSize = aDat.x * uScale / max(.5, -mv.z); }`,
        fragmentShader: `varying vec4 vC; varying vec2 vK;
          void main(){
            vec2 p = gl_PointCoord * 2. - 1.; 
            if (vK.x > 2.5) { vec2 h = vec2(p.x, .12 - p.y) * 1.3; float q = dot(h, h) - 1.; if (q * q * q > h.x * h.x * h.y * h.y * h.y || vC.a < .02) discard; gl_FragColor = vC;
              #include <colorspace_fragment>
              return; }
            float c = cos(vK.y), s = sin(vK.y); p = mat2(c,-s,s,c) * p;
            float a;
            if (vK.x < .5) a = smoothstep(1., vC.a < .5 ? 0. : .55, length(p));
            else if (vK.x < 1.5) { float an = atan(p.x, p.y); float r = length(p); float st = .64 + .20 * cos(an * 5.); a = smoothstep(st + .06, st - .06, r); }
            else a = step(abs(p.x), .75) * step(abs(p.y), .45);
            if (a * vC.a < .02) discard;
            gl_FragColor = vec4(vC.rgb, a * vC.a);
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.pts.frustumCulled = false;
    this.pts.renderOrder = 8;
    scene.add(this.pts);

    // footprints on sand and snow
    const fg = new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2);
    fg.scale(0.055, 1, 0.105);
    this.prints = new THREE.InstancedMesh(fg, new THREE.MeshBasicMaterial({ color: '#8a6236', transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 90);
    this.prints.frustumCulled = false;
    const z = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < 90; i++) this.prints.setMatrixAt(i, z);
    this.prints.renderOrder = 1;
    scene.add(this.prints);
  }

  burst(x: number, y: number, z: number, o: Burst) {
    for (let k = 0; k < o.n; k++) {
      const i = this.next;
      this.next = (this.next + 1) % MAX;
      const a = Math.random() * 6.283;
      const sp = (o.speed ?? 2) * (0.5 + Math.random() * 0.7);
      const e = o.flat ? 0 : Math.random();
      const sd = o.spread ?? 0.1;
      this.pos[i * 3] = x + (Math.random() - 0.5) * sd * 2;
      this.pos[i * 3 + 1] = y + (o.flat ? 0 : (Math.random() - 0.5) * sd * 2);
      this.pos[i * 3 + 2] = z + (Math.random() - 0.5) * sd * 2;
      this.vel[i * 3] = Math.cos(a) * sp;
      this.vel[i * 3 + 1] = (o.up ?? 2) * (0.4 + e);
      this.vel[i * 3 + 2] = Math.sin(a) * sp;
      this.full[i] = this.life[i] = (o.life ?? 0.7) * (0.7 + Math.random() * 0.6);
      this.grav[i] = o.gravity ?? 6;
      this.size[i] = (o.size ?? 0.16) * (0.7 + Math.random() * 0.6);
      this.c.set(Array.isArray(o.color) ? o.color[k % o.color.length]! : o.color);
      this.col[i * 4] = this.c.r;
      this.col[i * 4 + 1] = this.c.g;
      this.col[i * 4 + 2] = this.c.b;
      this.col[i * 4 + 3] = 1;
      this.alpha[i] = o.alpha ?? 1;
      this.dat[i * 3 + 1] = o.kind ?? 0;
      this.dat[i * 3 + 2] = Math.random() * 6.28;
    }
  }

  footprint(x: number, y: number, z: number, yaw: number) {
    const o = this.o;
    o.position.set(x, y + 0.015, z);
    o.rotation.y = yaw;
    o.updateMatrix();
    this.prints.setMatrixAt(this.printI, o.matrix);
    this.printI = (this.printI + 1) % 90;
    this.prints.instanceMatrix.needsUpdate = true;
  }

  /** Dark disc under a character: the main depth cue while jumping. */
  blob(): THREE.Mesh {
    const m = new THREE.Mesh(
      new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
        uniforms: { uA: { value: 0.4 } },
        vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
        fragmentShader: 'varying vec2 vP; uniform float uA; void main(){ gl_FragColor = vec4(.05,.07,.18, uA * smoothstep(1., .35, length(vP))); }',
      }),
    );
    m.renderOrder = 3;
    this.scene.add(m);
    this.blobs.push(m);
    return m;
  }

  /** Soft vertical light that marks a goal from far away. */
  static beam(color: string): THREE.Mesh {
    const g = new THREE.CylinderGeometry(0.55, 0.85, 26, 20, 1, true);
    g.translate(0, 13, 0);
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uC: { value: new THREE.Color(color) }, uTime: shared.uTime, uA: { value: 1 } },
        vertexShader: 'varying vec3 vN, vV; varying float vY; void main(){ vY = position.y / 26.; vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
        fragmentShader: `varying vec3 vN, vV; varying float vY; uniform vec3 uC; uniform float uTime, uA;
          void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
          float a = f * pow(1. - vY, 1.7) * (.30 + .08 * sin(uTime * 2. - vY * 22.)) * uA; gl_FragColor = vec4(uC * a, a); }`,
      }),
    );
    m.renderOrder = 5;
    return m;
  }

  update(dt: number) {
    for (let i = 0; i < MAX; i++) {
      const l = this.life[i]!;
      if (l <= 0) {
        this.dat[i * 3] = 0;
        continue;
      }
      const n = l - dt;
      this.life[i] = n;
      const k = Math.max(0, n / this.full[i]!);
      this.vel[i * 3 + 1]! -= this.grav[i]! * dt;
      const dr = Math.exp(-1.6 * dt);
      this.vel[i * 3]! *= dr;
      this.vel[i * 3 + 2]! *= dr;
      this.pos[i * 3]! += this.vel[i * 3]! * dt;
      this.pos[i * 3 + 1]! += this.vel[i * 3 + 1]! * dt;
      this.pos[i * 3 + 2]! += this.vel[i * 3 + 2]! * dt;
      this.col[i * 4 + 3] = Math.min(1, k * 2.2) * this.alpha[i]!;
      this.dat[i * 3] = this.size[i]! * (this.dat[i * 3 + 1]! < 0.5 ? 1.5 - k * 0.6 : Math.min(1, k * 3));
      this.dat[i * 3 + 2]! += dt * 3;
    }
    const g = this.pts.geometry;
    g.getAttribute('position').needsUpdate = true;
    g.getAttribute('aCol').needsUpdate = true;
    g.getAttribute('aDat').needsUpdate = true;
  }
}
