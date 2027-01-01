/** What is only seen at night: the light of the lamps and the fireflies. Nothing is drawn by day. */
import * as THREE from 'three';
import { shared } from '../engine/materials.ts';

const SUAU = 'float d = length(vP); float a = smoothstep(1., 0., d); gl_FragColor = vec4(uC * a * a * uK, 1.);';
export class Nits {
  readonly group = new THREE.Group();
  private readonly uK = { value: 0 };
  private readonly uCuques = { value: 0 };
  private readonly uOn = { value: new THREE.Vector3() };
  private readonly cuques: THREE.Points;

  constructor(llums: { x: number; y: number; z: number; terra: number; r: number }[], lluita: boolean) {
    const mat = (vertex: string, c: string) => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
      uniforms: { uC: { value: new THREE.Color(c) }, uK: this.uK },
      vertexShader: `varying vec2 vP; void main(){ vP = uv * 2. - 1.; ${vertex} }`,
      fragmentShader: `varying vec2 vP; uniform vec3 uC; uniform float uK; void main(){ ${SUAU}\n#include <colorspace_fragment>\n}`,
    });
    // the pool of light on the ground, and the halo, which always looks at the camera
    const terra = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat('gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);', '#a8632a'), llums.length);
    const halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), mat('vec4 c = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.); c.xy += position.xy * instanceMatrix[0].x; c.z += .5; gl_Position = projectionMatrix * c;', '#ffb35a'), llums.length);
    const o = new THREE.Object3D();
    llums.forEach((l, i) => {
      o.position.set(l.x, l.terra + 0.07, l.z);
      o.scale.setScalar(l.r * 3.1);
      o.updateMatrix();
      terra.setMatrixAt(i, o.matrix);
      o.position.y = l.y;
      o.scale.setScalar(l.r * 1.05);
      o.updateMatrix();
      halo.setMatrixAt(i, o.matrix);
    });
    terra.renderOrder = 4;
    halo.renderOrder = 7;
    const n = lluita ? 26 : 60;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, () => Math.random()), 3));
    this.cuques = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: shared.uTime, uOn: this.uOn, uK: this.uCuques },
      // they live in a box of 30 m that goes with the player: each one stays in its place and comes out at the other side
      vertexShader: `uniform float uTime, uK; uniform vec3 uOn; varying float vA; void main(){
        vec3 s = position; float f = s.x * 40. + s.z * 17.;
        vec2 w = s.xz * 30. + vec2(sin(uTime * .31 + f), cos(uTime * .27 + f * 1.3)) * 1.6;
        w = uOn.xz - 15. + mod(w - uOn.xz + 15., 30.);
        vec3 p = vec3(w.x, uOn.y + .35 + s.y * 1.9 + sin(uTime * .7 + f * 2.) * .35, w.y);
        vA = uK * smoothstep(.15, 1., sin(uTime * (1.1 + s.y) + f * 5.) * .5 + .5) * smoothstep(15., 11., distance(w, uOn.xz));
        vec4 mv = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = min(46., 190. / -mv.z); }`,
      fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord * 2. - 1.); float a = smoothstep(1., 0., d);
        gl_FragColor = vec4(vec3(.75, 1., .25) * (a * a * .55 + smoothstep(.24, .1, d)) * vA, 1.);
        #include <colorspace_fragment>
      }`,
    }));
    for (const m of [terra, halo, this.cuques]) {
      m.frustumCulled = false;
      this.group.add(m);
    }
  }
  /** on: whether there are fireflies here */
  update(nit: number, on: boolean, x: number, y: number, z: number, dt: number) {
    this.uK.value = nit;
    this.uCuques.value += ((on ? nit : 0) - this.uCuques.value) * Math.min(1, dt * 1.5);
    this.uOn.value.set(x, y, z);
    this.group.visible = nit > 0.02;
    this.cuques.visible = this.uCuques.value > 0.02;
  }
}
